import json
from collections.abc import Iterator
from dataclasses import replace
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.authz import registry
from cellscribe.core.config import Settings
from cellscribe.core.ids import uuid7
from cellscribe.main import create_app
from cellscribe.modules.field.phone import router as phone_router
from cellscribe.tests.integration import device_tools as tools
from cellscribe.tests.integration import field_phone_tools as phones
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        for name, value in tools.FIELD_ENV.items():
            patch.setenv(name, value)
        patch.setattr(registry, "is_released", tools.v1_released)
        app = create_app(Settings(environment="test", trusted_forwarders=()), tools.loader(database))
        app.include_router(phone_router.router)
        with TestClient(app, raise_server_exceptions=False) as found:
            yield found


def visit_state(database: Database, visit: UUID) -> str:
    with database.admin() as admin:
        row = admin.execute("SELECT state FROM field.visit WHERE id = %s", (visit,)).fetchone()
    assert row is not None
    return str(row[0])


def reassign(database: Database, phone: phones.Phone, to: UUID) -> None:
    detail = json.dumps({"previous_assignee_id": str(phone.user)})
    with database.admin() as admin:
        admin.execute("UPDATE field.visit SET assignee_id = %s WHERE id = %s", (to, phone.visit))
        admin.execute(
            "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
            "VALUES (%s, 'system', 'visit.assigned', %s, CAST(%s AS jsonb))",
            (phone.workspace, f"field.visit:{phone.visit}", detail),
        )


def test_the_assignee_starts_the_visit_by_recording_a_session(client: TestClient, database: Database) -> None:
    phone = phones.enrolled_with_visit(client, database)
    body = phones.session_body(phone, uuid7(), samples=0, results=0)
    made = client.post(phone.path("sessions"), headers=phone.headers(), json=body)
    assert (made.status_code, visit_state(database, phone.visit)) == (201, "in_progress")


def test_a_session_on_another_engineers_visit_is_refused_like_an_unknown_one(
    client: TestClient, database: Database
) -> None:
    phone = phones.enrolled_with_visit(client, database)
    user, headers = tools.field_person(database, phone.workspace)
    code = tools.issue(client, phone.workspace, phone.admin_headers, user).json()["code"]
    token = tools.new_token()
    assert tools.enrol(client, headers, code, token).status_code == 201
    stranger = replace(phone, user=user, token=token)
    body = phones.session_body(phone, uuid7(), samples=0, results=0)
    refused = client.post(stranger.path("sessions"), headers=stranger.headers(), json=body)
    unknown = phones.session_body(phone, uuid7(), samples=0, results=0)
    unknown["visit_id"] = str(uuid7())
    same = client.post(stranger.path("sessions"), headers=stranger.headers(), json=unknown)
    assert (refused.status_code, refused.json()["errors"]) == (422, same.json()["errors"])
    assert (refused.json()["errors"][0]["pointer"], visit_state(database, phone.visit)) == (
        "/visit_id",
        "assigned",
    )


def test_a_visit_reassigned_away_still_takes_the_session_without_changing_state(
    client: TestClient, database: Database
) -> None:
    phone = phones.enrolled_with_visit(client, database)
    other, _ = tools.field_person(database, phone.workspace)
    reassign(database, phone, other)
    body = phones.session_body(phone, uuid7(), samples=0, results=0)
    made = client.post(phone.path("sessions"), headers=phone.headers(), json=body)
    assert (made.status_code, visit_state(database, phone.visit)) == (201, "assigned")


# The phone's session create against visit ownership: the assignee, a past holder and a stranger.
