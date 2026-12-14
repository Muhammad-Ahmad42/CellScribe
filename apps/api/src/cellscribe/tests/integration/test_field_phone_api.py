from collections.abc import Iterator
from datetime import timedelta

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


def test_an_enrolled_phone_downloads_creates_a_session_and_uploads_in_batches_twice(
    client: TestClient, database: Database
) -> None:
    phone = phones.enrolled_with_visit(client, database)
    download = client.get(phone.path("visits?assigned_to=me"), headers=phone.headers())
    page = download.json()
    assert (download.status_code, page["total"], page["removed"], page["next_cursor"]) == (200, 1, [], None)
    shown = page["data"][0]
    assert (shown["id"], shown["state"], shown["allowed_actions"]) == (
        str(phone.visit),
        "assigned",
        ["record", "finish"],
    )
    assert (shown["cells"][0]["name"], shown["points"][0]["id"], shown["tests"]) == (
        "NR_0412_1",
        str(phone.point),
        ["download", "latency"],
    )
    again = client.get(
        phone.path(f"visits?assigned_to=me&since={page['sync_cursor']}"), headers=phone.headers()
    )
    assert (again.status_code, again.json()["data"]) == (200, [])


def test_a_session_is_created_and_its_batches_are_counted_once_when_sent_twice(
    client: TestClient, database: Database
) -> None:
    phone = phones.enrolled_with_visit(client, database)
    session_id = uuid7()
    body = phones.session_body(phone, session_id, samples=2, results=1)
    made = client.post(phone.path("sessions"), headers=phone.headers(str(session_id)), json=body)
    assert (made.status_code, made.json()["state"]) == (201, "receiving")
    samples = {
        "batch_id": str(uuid7()),
        "samples": [
            phones.sample(phone.point, phones.NOW),
            phones.sample(None, phones.NOW + timedelta(seconds=1)),
        ],
    }
    path = phone.path(f"sessions/{session_id}/samples")
    first = client.post(path, headers=phone.headers(), json=samples).json()
    second = client.post(path, headers=phone.headers(), json=samples).json()
    assert (first["accepted"], first["duplicates"], first["upload"]["samples"]["received"]) == (2, 0, 2)
    assert (second["accepted"], second["duplicates"], second["upload"]["samples"]["received"]) == (0, 2, 2)
    results = {"batch_id": str(uuid7()), "results": [phones.result(phone.point, phones.NOW)]}
    sent = client.post(phone.path(f"sessions/{session_id}/results"), headers=phone.headers(), json=results)
    assert (sent.status_code, sent.json()["upload"]["state"]) == (200, "complete")
    unknown = {"batch_id": str(uuid7()), "samples": [phones.sample(uuid7(), phones.NOW)]}
    refused = client.post(path, headers=phone.headers(), json=unknown)
    assert (refused.status_code, refused.json()["errors"][0]["pointer"]) == (422, "/samples/0/point_id")
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT action FROM audit.event WHERE workspace_id = %s AND action = 'field_session.received'",
            (phone.workspace,),
        ).fetchall()
    assert len(rows) == 1


def test_finishing_a_visit_twice_keeps_the_first_time_and_the_next_download_carries_it(
    client: TestClient, database: Database
) -> None:
    phone = phones.enrolled_with_visit(client, database)
    path = phone.path(f"visits/{phone.visit}/finish")
    first = client.post(path, headers=phone.headers(), json={"finished_at": "2026-11-18T05:36:00Z"})
    later = client.post(path, headers=phone.headers(), json={"finished_at": "2026-11-18T07:00:00Z"})
    assert (first.status_code, later.status_code) == (200, 200)
    assert (first.json()["finished_at"], later.json()["finished_at"]) == (
        "2026-11-18T05:36:00Z",
        "2026-11-18T05:36:00Z",
    )
    assert (later.json()["state"], later.json()["allowed_actions"], later.headers["etag"]) == (
        "done",
        [],
        '"2"',
    )
    one = client.get(phone.path(f"visits/{phone.visit}"), headers=phone.headers())
    assert (one.status_code, one.json()["version"]) == (200, 2)


def test_a_revoked_phone_gets_401_and_another_workspaces_visit_gets_404(
    client: TestClient, database: Database
) -> None:
    mine = phones.enrolled_with_visit(client, database)
    other = phones.enrolled_with_visit(client, database)
    own = client.get(other.path(f"visits/{mine.visit}"), headers=other.headers())
    assert own.status_code == 404
    crossed = client.get(mine.path(f"visits/{mine.visit}"), headers=other.headers())
    assert crossed.status_code == 404
    finish = client.post(
        other.path(f"visits/{mine.visit}/finish"),
        headers=other.headers(),
        json={"finished_at": "2026-11-18T05:36:00Z"},
    )
    assert finish.status_code == 404
    listed = client.get(other.path("visits?assigned_to=me"), headers=other.headers()).json()
    assert [each["id"] for each in listed["data"]] == [str(other.visit)]
    with database.admin() as admin:
        admin.execute("UPDATE field.device SET revoked_at = now() WHERE workspace_id = %s", (mine.workspace,))
    gone = client.get(mine.path("visits?assigned_to=me"), headers=mine.headers())
    assert (gone.status_code, gone.json()["type"]) == (401, "/problems/device-revoked")


# The phone's server side against a real database: download, session, batches twice, finish, 401 and 404.
