import asyncio
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.integrations.mail.interface import MailSendError
from cellscribe.job_kinds import job_registry
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.job_tools import work_once
from cellscribe.tests.integration.migration_tools import scratch_database

pytestmark = pytest.mark.integration
CREATE = "SELECT core.create_invitation(:o, :w, :r, :e)"
BUSY = MailSendError("busy", permanent=False)


def _invite(database: Database, suppressed: bool = False) -> tuple[UUID, UUID, str]:
    address = f"{uuid7()}@example.com"
    with database.admin() as admin:
        org = seed.organisation(admin)
        workspace = seed.workspace(admin, org)
        owner = seed.user(admin)
        seed.org_admin(admin, org, owner)
        if suppressed:
            admin.execute(
                "INSERT INTO delivery.suppression (workspace_id, address, reason) VALUES (%s, %s, 'bounced')",
                (workspace, address),
            )
    made = scalar(database, CREATE, {"o": org, "w": workspace, "r": "engineer", "e": address}, As(user=owner))
    assert isinstance(made, UUID)
    return org, made, address


def _drain(database: Database, sender: FakeSender) -> int:
    services = {"mail": sender, "mail_web_address": "https://app.test"}
    runs = 0
    while asyncio.run(work_once(database, job_registry(), "platform", services)):
        runs += 1
    return runs


def _row(database: Database, invitation: UUID) -> tuple[object, ...]:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT o.state, o.last_error, i.token_hash IS NULL FROM delivery.outbound o "
            "JOIN core.invitation i ON i.id = o.invitation_id WHERE o.invitation_id = %s",
            (invitation,),
        ).fetchone()
    assert row is not None
    return tuple(row)


def _limit_attempts(database: Database, invitation: UUID, limit: int) -> None:
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET max_attempts = %s "
            "WHERE kind = 'send_org' AND payload ->> 'invitation_id' = %s",
            (limit, str(invitation)),
        )


def test_a_suppressed_address_sends_nothing_fails_the_row_and_mints_no_token(database: Database) -> None:
    org, invitation, address = _invite(database, suppressed=True)
    sender = FakeSender()
    _drain(database, sender)
    assert [each for each in sender.sent if each.to == address] == []
    assert _row(database, invitation) == ("failed", "suppressed", True)
    with database.admin() as admin:
        actions = [
            row[0]
            for row in admin.execute(
                "SELECT action FROM audit.org_event WHERE organisation_id = %s", (org,)
            ).fetchall()
        ]
    assert "invitation.send_suppressed" in actions
    assert "invitation.token_issued" not in actions


def test_another_workspaces_suppression_does_not_stop_the_send(database: Database) -> None:
    _, invitation, address = _invite(database)
    with database.admin() as admin:
        other = seed.workspace(admin, seed.organisation(admin))
        admin.execute(
            "INSERT INTO delivery.suppression (workspace_id, address, reason) VALUES (%s, %s, 'bounced')",
            (other, address),
        )
    sender = FakeSender()
    _drain(database, sender)
    assert len([each for each in sender.sent if each.to == address]) == 1
    assert _row(database, invitation)[0] == "sent"


def test_a_temporary_failure_on_an_early_attempt_still_retries(database: Database) -> None:
    _, invitation, _ = _invite(database)
    _drain(database, FakeSender(BUSY))
    state, error, _ = _row(database, invitation)
    assert (state, error) == ("queued", "busy")


def test_a_temporary_failure_on_the_last_attempt_ends_the_row_failed(database: Database) -> None:
    _, invitation, _ = _invite(database)
    _limit_attempts(database, invitation, 1)
    _drain(database, FakeSender(BUSY))
    assert _row(database, invitation)[:2] == ("failed", "busy")


def test_the_migration_rolls_back_to_the_ticket_without_a_flag(database: Database) -> None:
    with scratch_database(database) as scratch:
        migrate(database, "p59_25", scratch)
        rollback(database, "p59_24", scratch)
        migrate(database, "p59_25", scratch)


# B186: a suppressed invitation address sends nothing, and a send job that runs out of attempts fails its row.
