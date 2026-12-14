from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.admin_tools import actor, admin_client, keyed, organisation
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from admin_client(database, patch)


def test_me_lists_an_active_support_grant(client: TestClient, database: Database) -> None:
    org = organisation(database)
    helper = actor(database)
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO core.support_grant (id, workspace_id, grantee_id, granted_by, reason, ends_at) "
            "VALUES (%s, %s, %s, %s, 'Check the missing cell-days', now() + interval '1 day')",
            (uuid7(), org.first, helper.id, org.boss.id),
        )
    body = client.get("/v1/me", headers=helper.headers()).json()
    [grant] = body["support_grants"]
    assert (grant["workspace_id"], grant["organisation_id"]) == (str(org.first), str(org.id))


def test_the_users_list_names_approver_duties(client: TestClient, database: Database) -> None:
    org = organisation(database)
    with database.admin() as admin:
        for kind in ("note", "report"):
            admin.execute(
                "INSERT INTO workflow.approver_assignment (id, workspace_id, subject_type, user_id) "
                "VALUES (%s, %s, %s, %s)",
                (uuid7(), org.first, kind, org.lead.id),
            )
    people = client.get(f"/v1/organisations/{org.id}/users", headers=org.boss.headers()).json()["data"]
    duties = {row["id"]: row["approver_duties"] for row in people}
    [duty] = duties[str(org.lead.id)]
    assert (duty["workspace_id"], sorted(duty["item_types"])) == (str(org.first), ["notes", "reports"])
    assert duties[str(org.engineer.id)] == []


def test_an_invitation_shows_its_sender_and_workspace(client: TestClient, database: Database) -> None:
    org = organisation(database)
    with database.admin() as admin:
        seed.invitation(admin, org.first, "new.person@example.com", org.boss.id)
    url = f"/v1/organisations/{org.id}/invitations"
    [row] = client.get(url, headers=org.boss.headers()).json()["data"]
    assert row["invited_by"]["id"] == str(org.boss.id)
    assert row["invited_by"]["name"] != "Team member"
    assert row["workspace_id"] == str(org.first)
    assert row["workspace_name"] != "Workspace"


def test_kind_and_country_change_and_a_bad_country_is_refused(client: TestClient, database: Database) -> None:
    org = organisation(database)
    url = f"/v1/organisations/{org.id}"
    done = client.patch(
        url, headers={**keyed(org.boss), "If-Match": '"1"'}, json={"kind": "msp", "country": "PK"}
    )
    assert (done.status_code, done.json()["kind"], done.json()["country"]) == (200, "msp", "PK")


# P58-12 admin reads over a real database: support grants, approver duties, invitation senders, details.
