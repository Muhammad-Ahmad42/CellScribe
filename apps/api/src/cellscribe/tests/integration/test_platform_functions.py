import asyncio
import hashlib
from uuid import UUID, uuid4

import psycopg
import pytest
from sqlalchemy import text

from cellscribe.core.operator import operator_transaction
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, scalar
from cellscribe.tests.integration.harness import Admin, Database, sessions
from cellscribe.tests.integration.job_tools import SCHEDULER, new_workspace

pytestmark = pytest.mark.integration

OPERATOR = As(login="cs_operator")
ISSUE = "SELECT core.first_admin_token(:i)"
PROVISION = "SELECT core.provision_organisation('Org', :e)"
SUBJECT = "SELECT core.user_id_for_subject('https://id.test', :s, :e, :v, 'Name')"


def _first_invitation(database: Database) -> tuple[UUID, UUID]:
    organisation = scalar(database, PROVISION, {"e": f"{uuid4()}@example.com"}, OPERATOR)
    assert isinstance(organisation, UUID)
    with database.admin() as admin:
        row = admin.execute(
            "SELECT id FROM core.invitation WHERE organisation_id = %s", (organisation,)
        ).fetchone()
    assert row is not None
    return organisation, UUID(str(row[0]))


def _hash(admin: Admin, invitation: UUID) -> object:
    row = admin.execute("SELECT token_hash FROM core.invitation WHERE id = %s", (invitation,)).fetchone()
    return None if row is None else row[0]


def test_the_first_admin_token_is_issued_to_the_scheduler_and_replaced_each_call(database: Database) -> None:
    organisation, invitation = _first_invitation(database)
    for who in (As(), OPERATOR):
        assert refusal(scalar(database, ISSUE, {"i": invitation}, who)) == "42501"
    first = scalar(database, ISSUE, {"i": invitation}, SCHEDULER)
    second = scalar(database, ISSUE, {"i": invitation}, SCHEDULER)
    assert isinstance(first, str)
    assert isinstance(second, str)
    assert len(first) == 64
    assert first != second
    with database.admin() as admin:
        assert _hash(admin, invitation) == hashlib.sha256(second.encode()).digest()
        platform = admin.execute(
            "SELECT detail::text FROM audit.platform_event WHERE target = %s", (f"invitation:{invitation}",)
        ).fetchall()
        org = admin.execute(
            "SELECT count(*) FROM audit.org_event "
            "WHERE organisation_id = %s AND action = 'invitation.token_issued'",
            (organisation,),
        ).fetchone()
        outbox = admin.execute(
            "SELECT count(*) FROM core.event_outbox WHERE resource_id = %s", (first,)
        ).fetchone()
    assert len(platform) == 2
    assert all(first not in str(row[0]) and second not in str(row[0]) for row in platform)
    assert (org, outbox) == ((2,), (0,))


REFUSALS = {
    "withdrawn": ("UPDATE core.invitation SET revoked_at = now() WHERE id = %s", "CS404"),
    "accepted": ("UPDATE core.invitation SET accepted_at = now() WHERE id = %s", "CS409"),
    "expired": ("UPDATE core.invitation SET expires_at = now() - interval '1 minute' WHERE id = %s", "CS410"),
    "invited by a person": (
        "UPDATE core.invitation SET invited_by = (SELECT id FROM core.app_user LIMIT 1) WHERE id = %s",
        "CS404",
    ),
}


@pytest.mark.parametrize("case", sorted(REFUSALS))
def test_the_first_admin_token_refuses_every_other_invitation(database: Database, case: str) -> None:
    _, invitation = _first_invitation(database)
    change, state = REFUSALS[case]
    with database.admin() as admin:
        seed.user(admin)
        admin.execute(change, (invitation,))
    assert refusal(scalar(database, ISSUE, {"i": invitation}, SCHEDULER)) == state


def test_the_first_admin_token_refuses_member_and_unknown_invitations(database: Database) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        member, _ = seed.invitation(admin, workspace, "member@example.com")
    assert refusal(scalar(database, ISSUE, {"i": member}, SCHEDULER)) == "CS404"
    assert refusal(scalar(database, ISSUE, {"i": uuid4()}, SCHEDULER)) == "CS404"


def _mark_support(database: Database, user: UUID, operator: str | None) -> None:
    async def scenario() -> None:
        call = text("SELECT core.set_support_user(:u, true)")
        async with sessions(database, "cs_operator") as pool:
            if operator is None:
                async with pool() as session, session.begin():
                    await session.execute(call, {"u": user})
                return
            async with operator_transaction(pool, operator) as session:
                await session.execute(call, {"u": user})

    asyncio.run(scenario())


def test_platform_actions_record_the_operator_only_from_an_operator_session(database: Database) -> None:
    with database.admin() as admin:
        named, unnamed = seed.user(admin), seed.user(admin)
    _mark_support(database, named, "alice.ops")
    _mark_support(database, unnamed, None)
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT target, actor FROM audit.platform_event WHERE target = ANY(%s)",
            ([f"user:{named}", f"user:{unnamed}"],),
        ).fetchall()
    actors = {str(target): str(actor) for target, actor in rows}
    assert actors == {f"user:{named}": "operator:alice.ops", f"user:{unnamed}": "system"}
    with pytest.raises(ValueError, match="operator name"):
        _mark_support(database, named, "Alice; DROP")


def test_an_operator_actor_is_refused_on_the_organisation_chain(database: Database) -> None:
    with database.admin() as admin:
        organisation = seed.organisation(admin)
        admin.execute("SET cellscribe.operator = 'alice'")
        with pytest.raises(psycopg.errors.InsufficientPrivilege):
            admin.execute(
                "INSERT INTO audit.org_event (organisation_id, seq, actor, action, target, prev_hash, hash) "
                "VALUES (%s, 0, 'operator:alice', 'x', 'y', '', '')",
                (organisation,),
            )


def _version(database: Database, subject: str) -> tuple[object, ...]:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT xmin::text, email, email_verified FROM core.app_user WHERE idp_subject = %s", (subject,)
        ).fetchone()
    assert row is not None
    return tuple(row)


def test_a_sign_in_writes_the_user_only_when_email_or_mark_changed(database: Database) -> None:
    subject = f"subject-{uuid4()}"
    params = {"s": subject, "e": f"{subject}@example.com", "v": True}
    user = scalar(database, SUBJECT, params)
    first = _version(database, subject)
    assert scalar(database, SUBJECT, params) == user
    assert _version(database, subject) == first
    assert scalar(database, SUBJECT, {**params, "v": False}) == user
    changed = _version(database, subject)
    assert changed[0] != first[0]
    assert changed[2] is False
    assert scalar(database, SUBJECT, {**params, "e": "new@example.com", "v": False}) == user
    assert _version(database, subject)[1] == "new@example.com"


# B103, B106 and B114: the first admin's token, the operator actor, and sign-ins that write only on change.
