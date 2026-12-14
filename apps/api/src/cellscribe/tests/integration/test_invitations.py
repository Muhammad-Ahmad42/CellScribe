import hashlib
import secrets
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Admin, Database

pytestmark = pytest.mark.integration

ACCEPT = "SELECT target_id FROM core.accept_invitation(:token)"
PROVISION = "SELECT core.provision_organisation(:name, :email)"
OPERATOR = As(login="cs_operator")


def _token(admin: Admin, invitation: UUID) -> str:
    token = secrets.token_hex(32)
    admin.execute(
        "UPDATE core.invitation SET token_hash = %s WHERE id = %s",
        (hashlib.sha256(token.encode()).digest(), invitation),
    )
    return token


def _invitation_of(admin: Admin, organisation: object) -> UUID:
    row = admin.execute("SELECT id FROM core.invitation WHERE organisation_id = %s", (organisation,))
    found = row.fetchone()
    assert found is not None
    return UUID(str(found[0]))


def test_only_the_operator_provisions(database: Database) -> None:
    assert refusal(scalar(database, PROVISION, {"name": "Org", "email": "a@example.com"})) == "42501"
    organisation = scalar(database, PROVISION, {"name": "Northwind", "email": "f@example.com"}, OPERATOR)
    with database.admin() as admin:
        found = admin.execute(
            "SELECT kind, workspace_id, expires_at > now() + interval '6 days' FROM core.invitation "
            "WHERE organisation_id = %s",
            (organisation,),
        ).fetchone()
    assert found == ("organisation_admin", None, True)


def test_the_first_admin_accepts_once(database: Database) -> None:
    organisation = scalar(database, PROVISION, {"name": "Westwind", "email": "Owner@Example.com"}, OPERATOR)
    with database.admin() as admin:
        token = _token(admin, _invitation_of(admin, organisation))
        person = seed.user(admin, email="owner@example.com")
    assert scalar(database, ACCEPT, {"token": token}, As(user=person)) == organisation
    is_admin = scalar(database, "SELECT core.is_org_admin(:o)", {"o": organisation}, As(user=person))
    assert is_admin is True
    assert refusal(scalar(database, ACCEPT, {"token": token}, As(user=person))) == "CS409"


def test_a_member_invitation_creates_the_membership(database: Database) -> None:
    address = f"{secrets.token_hex(4)}@example.com"
    with database.admin() as admin:
        workspace = seed.workspace(admin, seed.organisation(admin))
        person = seed.user(admin, email=address)
        _, token = seed.invitation(admin, workspace, address)
    assert scalar(database, ACCEPT, {"token": token}, As(user=person)) == workspace
    found = run(
        database, "SELECT role FROM core.membership WHERE user_id = :p", {"p": person}, As(user=person)
    )
    assert found == [("reviewer",)]


@pytest.mark.parametrize(
    ("verified", "same_address", "expired", "expected"),
    [(False, True, False, "CS403"), (True, False, False, "CS403"), (True, True, True, "CS410")],
)
def test_acceptance_is_refused(
    database: Database, verified: bool, same_address: bool, expired: bool, expected: str
) -> None:
    address = f"{secrets.token_hex(4)}@example.com"
    with database.admin() as admin:
        workspace = seed.workspace(admin, seed.organisation(admin))
        person = seed.user(admin, email=address, verified=verified)
        invited = address if same_address else "other@example.com"
        _, token = seed.invitation(admin, workspace, invited, expires="0 seconds" if expired else "7 days")
    assert refusal(scalar(database, ACCEPT, {"token": token}, As(user=person))) == expected


def test_an_unknown_token_or_no_user_is_not_valid(database: Database) -> None:
    unknown = secrets.token_hex(32)
    assert refusal(scalar(database, ACCEPT, {"token": unknown}, As(user=uuid7()))) == "CS404"
    assert refusal(scalar(database, ACCEPT, {"token": unknown})) == "CS404"
    assert refusal(scalar(database, ACCEPT, {"token": ""}, As(user=uuid7()))) == "CS404"


# Provisioning by the operator only; core.accept_invitation: verified, same address, once, before it expires.
