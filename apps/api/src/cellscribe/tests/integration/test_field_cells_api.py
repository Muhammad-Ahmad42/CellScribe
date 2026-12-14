from collections.abc import Iterator
from dataclasses import dataclass

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response

from cellscribe.core.authz import registry
from cellscribe.core.config import Settings
from cellscribe.main import create_app
from cellscribe.modules.field.phone import router as phone_router
from cellscribe.modules.field.web import router as web_router
from cellscribe.tests.integration import access_app
from cellscribe.tests.integration import device_tools as tools
from cellscribe.tests.integration import field_phone_tools as phones
from cellscribe.tests.integration import field_web_tools as web
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import headers_for

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        for name, value in tools.FIELD_ENV.items():
            patch.setenv(name, value)
        patch.setattr(registry, "is_released", tools.v1_released)
        app = create_app(Settings(environment="test", trusted_forwarders=()), tools.loader(database))
        app.include_router(web_router.router)
        app.include_router(phone_router.router)
        with TestClient(app, raise_server_exceptions=False) as found:
            yield found


@dataclass(frozen=True)
class Manager:
    client: TestClient
    space: web.Space
    headers: dict[str, str]

    def get(self, tail: str) -> Response:
        return self.client.get(self.space.path(tail), headers=self.headers)

    def patch(
        self, cell: int, version: str | None, body: object, who: dict[str, str] | None = None
    ) -> Response:
        sent = web.keyed(who or self.headers)
        if version is not None:
            sent = {**sent, "If-Match": version}
        return self.client.patch(self.space.path(f"cells/{cell}"), headers=sent, json=body)


def manager_of(client: TestClient, database: Database) -> Manager:
    space = web.new_space(database)
    with database.admin() as admin:
        access_app.workspace_flag(admin, space.workspace, "sites_and_cells", True)
    headers, _ = headers_for(database, space.workspace, "workspace_admin")
    return Manager(client, space, headers)


def test_j9_lists_pages_and_filters_cells_and_refuses_a_field_engineer(
    client: TestClient, database: Database
) -> None:
    mine = manager_of(client, database)
    page = mine.get("cells").json()
    assert (page["total"], page["site_count"], page["without_site"]) == (2, 1, 0)
    assert (page["allowed_actions"], page["next_cursor"], page["data"][0]["version"]) == (
        ["import", "correct"],
        None,
        1,
    )
    first = mine.get("cells?limit=1").json()
    second = mine.get(f"cells?limit=1&cursor={first['next_cursor']}").json()
    assert [first["data"][0]["name"], second["data"][0]["name"]] == ["NR_0412_1", "NR_0412_2"]
    assert (mine.get("cells?q=0412_2&rat=NR").json()["total"], mine.get("cells?rat=LTE").json()["total"]) == (
        1,
        0,
    )
    assert mine.get("cells?limit=0").status_code == 422
    field = client.get(mine.space.path("cells"), headers=mine.space.engineer_headers)
    assert field.status_code == 403


def test_j9_corrects_with_if_match_validation_and_permission(client: TestClient, database: Database) -> None:
    mine = manager_of(client, database)
    cell = mine.space.cells[1]
    done = mine.patch(cell, '"1"', {"azimuth_deg": 125, "band": None})
    assert (done.status_code, done.headers["etag"], done.json()["azimuth_deg"]) == (200, '"2"', 125)
    assert mine.get(f"cells/{cell}").headers["etag"] == '"2"'
    assert mine.patch(cell, '"1"', {"azimuth_deg": 130}).status_code == 412
    assert mine.patch(cell, None, {"sector": 3}).status_code == 428
    assert mine.patch(cell, '"2"', {}).status_code == 422
    assert mine.patch(cell, '"2"', {"region_id": str(mine.space.plan)}).status_code == 422
    assert mine.patch(cell, '"2"', {"latitude": 1.5}, mine.space.planner).status_code == 403
    place = {"site_code": "0999", "latitude": 1.5, "longitude": 2.5}
    moved = mine.patch(cell, '"2"', place)
    assert (moved.status_code, moved.json()["site"]["code"], moved.json()["site"]["lat"]) == (
        200,
        "0999",
        1.5,
    )


def test_j9_hides_another_workspaces_cells_and_audits_the_old_and_new_values(
    client: TestClient, database: Database
) -> None:
    mine, other = manager_of(client, database), manager_of(client, database)
    cell = mine.space.cells[0]
    assert other.patch(cell, '"1"', {"sector": 3}).status_code == 404
    assert cell not in [row["id"] for row in other.get("cells").json()["data"]]
    assert mine.patch(cell, '"1"', {"azimuth_deg": 125}).status_code == 200
    with database.admin() as admin:
        found = admin.execute(
            "SELECT detail FROM audit.event WHERE workspace_id = %s AND action = 'cell.corrected'",
            (mine.space.workspace,),
        ).fetchall()
    assert [row[0] for row in found] == [{"old": {"azimuth_deg": 0}, "new": {"azimuth_deg": 125}}]


def test_assigning_a_visit_audits_the_previous_assignee_and_a_phone_without_a_version_gets_426(
    client: TestClient, database: Database
) -> None:
    space = web.new_space(database)
    visit = web.planned_visit(client, space, None)
    sent = {**web.keyed(space.planner), "If-Match": '"1"'}
    body = {"assignee_id": str(space.engineer)}
    assert client.patch(space.path(f"visits/{visit}"), headers=sent, json=body).status_code == 200
    with database.admin() as admin:
        row = admin.execute(
            "SELECT detail ->> 'previous_assignee_id' FROM audit.event WHERE workspace_id = %s "
            "AND action = 'visit.assigned'",
            (space.workspace,),
        ).fetchone()
    assert row is not None
    assert row[0] == ""
    phone = phones.enrolled_with_visit(client, database)
    bare = {k: v for k, v in phone.headers().items() if k != "X-App-Version"}
    refused = client.get(phone.path("visits?assigned_to=me"), headers=bare)
    assert (refused.status_code, refused.json()["type"]) == (426, "/problems/app-too-old")


# Integration tests for J9's list and correction, the assigned visit's audit and the phone's 426.
