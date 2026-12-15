import asyncio
from contextlib import contextmanager
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.integrations.mail.interface import MailSendError
from cellscribe.job_kinds import job_registry
from cellscribe.tests.integration import platform_tools as tools
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.audit_tools import org_actions
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.job_tools import work_once
from cellscribe.tests.integration.migration_tools import scratch_database

pytestmark = pytest.mark.integration
CREATE = "SELECT core.create_invitation(:o, :w, :r, :e)"
RESEND = "SELECT core.resend_invitation(:i)"
TICKET = "SELECT token FROM core.invitation_send_ticket(:i)"
DENIED = "42501"
app_copy = contextmanager(tools.client_for)


def _team(database: Database) -> tuple[UUID, UUID, UUID]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        workspace = seed.workspace(admin, org)
        owner = seed.user(admin)
        seed.org_admin(admin, org, owner)
    return org, workspace, owner


def _invite(database: Database) -> tuple[UUID, UUID, UUID, str]:
    org, workspace, owner = _team(database)
    address = f"{uuid7()}@example.com"
    made = scalar(database, CREATE, {"o": org, "w": workspace, "r": "engineer", "e": address}, As(user=owner))
    assert isinstance(made, UUID)
    return org, owner, made, address


def _jobs(database: Database, invitation: UUID) -> list[str]:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT dedupe_key FROM core.job WHERE kind = 'send_org' AND payload ->> 'invitation_id' = %s "
            "ORDER BY id",
            (str(invitation),),
        ).fetchall()
    return [str(row[0]) for row in rows]


def _drain(database: Database, sender: FakeSender) -> None:
    services = {"mail": sender, "mail_web_address": "https://app.test"}
    while asyncio.run(work_once(database, job_registry(), "platform", services)):
        pass


def test_the_app_login_can_no_longer_read_or_mint_a_raw_token(database: Database) -> None:
    _, owner, invitation, _ = _invite(database)
    for statement in (
        "SELECT core.reissue_invitation_token(:i)",
        "SELECT core.member_invitation_for_send(:i)",
        TICKET,
    ):
        assert refusal(run(database, statement, {"i": invitation}, As(user=owner))) == DENIED


def test_a_create_and_each_resend_queue_one_send_in_the_same_transaction(database: Database) -> None:
    _, owner, invitation, _ = _invite(database)
    assert len(_jobs(database, invitation)) == 1
    assert scalar(database, RESEND, {"i": invitation}, As(user=owner)) is not None
    assert scalar(database, RESEND, {"i": invitation}, As(user=owner)) is not None
    assert len(set(_jobs(database, invitation))) == 3


def test_the_send_job_mails_a_working_link_and_records_it_on_the_organisation(database: Database) -> None:
    org, _, invitation, address = _invite(database)
    sender = FakeSender()
    _drain(database, sender)
    mine = [each for each in sender.sent if each.to == address]
    assert len(mine) == 1
    assert "https://app.test/invitations/" in mine[0].text
    token = mine[0].text.split("https://app.test/invitations/")[1].split()[0].strip(".")
    assert run(database, "SELECT state FROM core.invitation_preview(:t)", {"t": token}) == [("valid",)]
    with database.admin() as admin:
        row = admin.execute(
            "SELECT state, workspace_id FROM delivery.outbound WHERE invitation_id = %s", (invitation,)
        ).fetchone()
        assert row is not None
        assert (row[0], row[1]) == ("sent", None)
        steps = [each[0] for each in org_actions(admin, org)]
    assert steps.count("invitation.token_issued") == 1


def test_a_withdrawn_invitation_sends_nothing_and_the_job_ends(database: Database) -> None:
    _, owner, invitation, address = _invite(database)
    assert scalar(database, "SELECT core.withdraw_invitation(:i)", {"i": invitation}, As(user=owner)) is True
    sender = FakeSender()
    _drain(database, sender)
    assert [each for each in sender.sent if each.to == address] == []


def test_a_permanent_refusal_fails_the_row_without_a_retry(database: Database) -> None:
    _, _, invitation, _ = _invite(database)
    _drain(database, FakeSender(MailSendError("mailbox_gone", permanent=True)))
    with database.admin() as admin:
        row = admin.execute(
            "SELECT state, last_error FROM delivery.outbound WHERE invitation_id = %s", (invitation,)
        ).fetchone()
    assert row == ("failed", "mailbox_gone")


def _body(space: UUID, domains: list[str]) -> dict[str, object]:
    return {
        "enabled": False,
        "protocol": "oidc",
        "provider_url": "https://login.company.example/realms/ops",
        "client_id": "cellscribe",
        "client_secret": "typed-in-the-form-9",
        "domains": domains,
        "mappings": [{"group": "Engineers", "role": "engineer", "workspace_id": str(space)}],
    }


def test_sso_domains_refuse_a_public_mail_domain_and_one_another_organisation_holds(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    org, spaces, boss = tools.organisation_with(database, ("single_sign_on",))
    other, other_spaces, other_boss = tools.organisation_with(database, ("single_sign_on",))
    held = f"{spaces[0].hex}.example"
    headers = {**tools.keyed(boss.headers()), "If-Match": '"1"'}
    theirs = {**tools.keyed(other_boss.headers()), "If-Match": '"1"'}
    with app_copy(database, monkeypatch) as client:
        first = client.put(f"/v1/organisations/{org}/sso", headers=headers, json=_body(spaces[0], [held]))
        assert (first.status_code, first.headers["ETag"]) == (200, '"2"')
        assert first.json()["domains"] == [held]
        taken = client.put(
            f"/v1/organisations/{other}/sso", headers=theirs, json=_body(other_spaces[0], [held])
        )
        assert taken.status_code == 422
        assert taken.json()["errors"][0]["pointer"] == "/domains/0"
        public = client.put(
            f"/v1/organisations/{other}/sso",
            headers={**tools.keyed(other_boss.headers()), "If-Match": '"1"'},
            json=_body(other_spaces[0], ["gmail.com"]),
        )
        assert public.status_code == 422
        own = client.put(
            f"/v1/organisations/{org}/sso",
            headers={**tools.keyed(boss.headers()), "If-Match": '"2"'},
            json=_body(spaces[0], [held]),
        )
        assert own.status_code == 200


def test_a_domain_check_by_another_organisations_admin_is_refused(database: Database) -> None:
    org, _, _ = _team(database)
    _, _, stranger = _team(database)
    found = scalar(
        database, "SELECT core.sso_domains_taken(:o, ARRAY['x.example'])", {"o": org}, As(user=stranger)
    )
    assert refusal(found) == "CS403"


def test_the_migration_applies_and_rolls_back(database: Database) -> None:
    check = "SELECT has_function_privilege('cs_app', 'core.reissue_invitation_token(uuid)', 'EXECUTE')"
    with scratch_database(database) as name:
        migrate(database, "p59_19", name)
        with database.admin(name) as admin:
            assert admin.execute(check).fetchone() == (False,)
        rollback(database, "p59_18", name)
        with database.admin(name) as admin:
            assert admin.execute(check).fetchone() == (True,)
            assert admin.execute(
                "SELECT to_regprocedure('core.invitation_send_ticket(uuid)')"
            ).fetchone() == (None,)
        migrate(database, "p59_19", name)


# B184 and B163's send_org: tokens kept from cs_app, the queued platform send, and unique SSO domains.
