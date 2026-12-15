import hashlib
import secrets
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.audit_tools import actions, org_actions
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

CREATE = "SELECT core.create_invitation(:o, :w, :r, :e)"
ACCEPT = "SELECT target_id FROM core.accept_invitation(:t)"
PREVIEW = "SELECT state FROM core.invitation_preview(:t)"


def _token(database: Database, invitation: object) -> str:
    token = secrets.token_hex(32)
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.invitation SET token_hash = %s WHERE id = %s",
            (hashlib.sha256(token.encode()).digest(), invitation),
        )
    return token


def _team(database: Database) -> tuple[UUID, UUID, UUID, UUID, UUID]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        workspace = seed.workspace(admin, org)
        owner, lead, engineer = seed.user(admin), seed.user(admin), seed.user(admin)
        seed.org_admin(admin, org, owner)
        seed.member(admin, workspace, lead, "workspace_admin")
        seed.member(admin, workspace, engineer)
    return org, workspace, owner, lead, engineer


def _create(
    database: Database, who: As, workspace: UUID | None, email: str, org: UUID | None = None
) -> object:
    role = None if workspace is None else "viewer"
    return scalar(database, CREATE, {"o": org, "w": workspace, "r": role, "e": email}, who)


def test_the_application_cannot_write_or_read_the_hash_directly(database: Database) -> None:
    org, workspace, _, lead, _ = _team(database)
    who = As(workspace=workspace, user=lead)
    forged = (
        "INSERT INTO core.invitation (id, organisation_id, workspace_id, role, email, invited_by, "
        "expires_at) VALUES (:i, :o, :w, 'workspace_admin', 'x@example.com', :u, '9999-12-31')"
    )
    params = {"i": uuid7(), "o": org, "w": workspace, "u": lead}
    assert refusal(run(database, forged, params, who)) == "42501"
    assert refusal(run(database, "UPDATE core.invitation SET accepted_at = NULL", who=who)) == "42501"
    assert refusal(run(database, "SELECT token_hash FROM core.invitation", who=who)) == "42501"
    assert run(database, "SELECT count(*) FROM core.invitation", who=who) == [(0,)]


def test_a_workspace_admin_invites_with_fixed_inviter_and_expiry_on_both_chains(database: Database) -> None:
    org, workspace, _, lead, engineer = _team(database)
    email = f"{uuid7()}@example.com"
    assert refusal(_create(database, As(workspace=workspace, user=engineer), workspace, email)) == "CS403"
    assert refusal(_create(database, As(user=lead), workspace, email)) == "CS403"
    created = _create(database, As(workspace=workspace, user=lead), workspace, email)
    assert isinstance(created, UUID)
    with database.admin() as admin:
        row = admin.execute(
            "SELECT invited_by, expires_at BETWEEN now() + interval '6 days 23 hours' AND now() + interval "
            "'7 days 1 minute', token_hash IS NULL FROM core.invitation WHERE id = %s",
            (created,),
        ).fetchone()
        assert row == (lead, True, True)
        assert actions(admin, workspace) == ["invitation.created"]
        assert org_actions(admin, org) == [("invitation.created", workspace, 1)]
    assert run(database, PREVIEW, {"t": _token(database, created)}) == [("valid",)]


def test_acceptance_is_once_and_the_stored_hash_is_not_a_credential(database: Database) -> None:
    _, workspace, owner, _, _ = _team(database)
    email = f"{uuid7()}@example.com"
    with database.admin() as admin:
        joiner = seed.user(admin, email=email)
    invitation = _create(database, As(user=owner), workspace, email)
    assert isinstance(invitation, UUID)
    token = _token(database, invitation)
    with database.admin() as admin:
        stored = admin.execute(
            "SELECT encode(token_hash, 'hex') FROM core.invitation WHERE id = %s", (invitation,)
        )
        hashed = stored.fetchone()
    assert hashed is not None
    assert refusal(scalar(database, ACCEPT, {"t": hashed[0]}, As(user=joiner))) == "CS404"
    assert scalar(database, ACCEPT, {"t": token}, As(user=joiner)) == workspace
    assert refusal(scalar(database, ACCEPT, {"t": token}, As(user=joiner))) == "CS409"
    resend = "SELECT core.resend_invitation(:i)"
    assert refusal(scalar(database, resend, {"i": invitation}, As(user=owner))) == "CS404"
    withdraw = "SELECT core.withdraw_invitation(:i)"
    assert scalar(database, withdraw, {"i": invitation}, As(user=owner)) is False


def test_withdrawal_and_reissue_are_admin_only_and_audited(database: Database) -> None:
    org, workspace, owner, lead, engineer = _team(database)
    created = _create(database, As(workspace=workspace, user=lead), workspace, f"{uuid7()}@example.com")
    assert isinstance(created, UUID)
    invitation, first = created, _token(database, created)
    reissue, withdraw = "SELECT core.resend_invitation(:i)", "SELECT core.withdraw_invitation(:i)"
    engineer_ctx = As(workspace=workspace, user=engineer)
    assert refusal(scalar(database, reissue, {"i": invitation}, engineer_ctx)) == "CS404"
    assert scalar(database, reissue, {"i": invitation}, As(user=owner)) is not None
    second = _token(database, invitation)
    assert run(database, PREVIEW, {"t": first}) == [("invalid",)]
    assert run(database, PREVIEW, {"t": second}) == [("valid",)]
    assert scalar(database, withdraw, {"i": invitation}, As(workspace=workspace, user=lead)) is True
    assert run(database, PREVIEW, {"t": second}) == [("invalid",)]
    steps = ["invitation.created", "invitation.reissued", "invitation.withdrawn"]
    with database.admin() as admin:
        assert actions(admin, workspace) == steps
        assert org_actions(admin, org) == [(step, workspace, seq) for seq, step in enumerate(steps, 1)]


def test_only_an_organisation_admin_invites_an_organisation_admin(database: Database) -> None:
    org, workspace, owner, lead, _ = _team(database)
    email = f"{uuid7()}@example.com"
    assert refusal(_create(database, As(workspace=workspace, user=lead), None, email, org)) == "CS403"
    created = _create(database, As(user=owner), None, email, org)
    assert isinstance(created, UUID)
    with database.admin() as admin:
        assert actions(admin, workspace) == []
        assert org_actions(admin, org) == [("invitation.created", None, None)]


# Invitations are written only by the admin functions: fixed inviter and expiry, audited, hash never usable.
