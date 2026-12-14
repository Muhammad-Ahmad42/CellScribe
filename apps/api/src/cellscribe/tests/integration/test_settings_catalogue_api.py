from collections.abc import Iterator
from typing import Any
from uuid import uuid4

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.settings_tools import add_map, base, park_jobs, seed_catalogue, settings_app
from cellscribe.tests.integration.sources_tools import Space, audit_actions, headers_for, new_space

pytestmark = pytest.mark.integration


@pytest.fixture(autouse=True)
def parked(database: Database) -> Iterator[None]:
    yield
    park_jobs(database)


@pytest.fixture(scope="module")
def client(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[TestClient]:
    root = tmp_path_factory.mktemp("catalogue")
    with TestClient(settings_app(database, root), raise_server_exceptions=False) as found:
        yield found


def space_with_kpis(database: Database) -> Space:
    space = new_space(database)
    with database.admin() as admin:
        seed_catalogue(admin, space.workspace)
        add_map(admin, space, space.mailbox_source)
    return space


def patch(
    client: TestClient, space: Space, slot: int, body: dict[str, Any], version: str | None = '"1"'
) -> httpx2.Response:
    headers = {**space.admin, "Idempotency-Key": str(uuid4())}
    if version is not None:
        headers["If-Match"] = version
    return client.patch(f"{base(space)}/kpis/{slot}", json=body, headers=headers)


def test_the_catalogue_is_read_in_slot_order_with_counters_and_the_edit_action(
    client: TestClient, database: Database
) -> None:
    space = space_with_kpis(database)
    plain = client.get(f"{base(space)}/kpis", headers=space.engineer).json()
    assert [k["slot"] for k in plain["data"]] == [1, 2, 3]
    assert set(plain["data"][0]) == {"slot", "code", "name", "unit", "better"}
    admin = client.get(f"{base(space)}/kpis/settings", headers=space.admin).json()
    assert admin["withheld_actions"] == []
    assert [(k["slot"], k["has_counters"], k["target"]) for k in admin["data"]] == [
        (1, True, 2.0),
        (2, False, 98.0),
        (3, False, None),
    ]
    held = client.get(f"{base(space)}/kpis/settings", headers=space.engineer).json()["withheld_actions"]
    assert [(h["action"], h["code"]) for h in held] == [("edit", "missing_capability")]
    assert "Workspace admin" in held[0]["required_roles"]


def test_the_lists_page_by_cursor_and_refuse_a_bad_cursor(client: TestClient, database: Database) -> None:
    space = space_with_kpis(database)
    first = client.get(f"{base(space)}/kpis?limit=2", headers=space.admin).json()
    assert ([k["slot"] for k in first["data"]], first["next_cursor"] is not None) == ([1, 2], True)
    second = client.get(f"{base(space)}/kpis?limit=2&cursor={first['next_cursor']}", headers=space.admin)
    assert ([k["slot"] for k in second.json()["data"]], second.json()["next_cursor"]) == ([3], None)
    bad = client.get(f"{base(space)}/kpis?cursor=zzz", headers=space.admin)
    assert (bad.status_code, bad.json()["errors"][0]["pointer"]) == (422, "/cursor")


def test_groups_list_by_kind_then_name_with_their_cell_counts(client: TestClient, database: Database) -> None:
    space = space_with_kpis(database)
    with database.admin() as admin:
        for kind, name in (("custom", "Hot"), ("cluster", "B"), ("region", "North"), ("cluster", "A")):
            admin.execute(
                "INSERT INTO net.cell_group (id, workspace_id, kind, name) VALUES (%s, %s, %s, %s)",
                (uuid7(), space.workspace, kind, name),
            )
    page = client.get(f"{base(space)}/groups?limit=3", headers=space.engineer).json()
    assert [(g["kind"], g["name"], g["cell_count"]) for g in page["data"]] == [
        ("region", "North", 0),
        ("cluster", "A", 0),
        ("cluster", "B", 0),
    ]
    rest = client.get(f"{base(space)}/groups?limit=3&cursor={page['next_cursor']}", headers=space.engineer)
    assert [g["name"] for g in rest.json()["data"]] == ["Hot"]


def test_a_member_without_the_capability_is_refused_and_another_workspace_sees_nothing(
    client: TestClient, database: Database
) -> None:
    space, other = space_with_kpis(database), space_with_kpis(database)
    field_engineer = headers_for(database, space.workspace, "field_engineer")[0]
    assert client.get(f"{base(space)}/kpis", headers=field_engineer).status_code == 403
    assert client.get(f"{base(space)}/groups", headers=field_engineer).status_code == 403
    denied = patch(client, space, 1, {"target": 1}).status_code
    assert denied == 200
    engineer = {**space.engineer, "Idempotency-Key": "k", "If-Match": '"1"'}
    assert client.patch(f"{base(space)}/kpis/1", json={"target": 1}, headers=engineer).status_code == 403
    assert client.get(f"{base(other)}/kpis", headers=space.admin).status_code == 404
    crossed = {**space.admin, "Idempotency-Key": "k2", "If-Match": '"1"'}
    assert client.patch(f"{base(other)}/kpis/1", json={"target": 2}, headers=crossed).status_code == 404


def test_a_missing_if_match_is_428_a_stale_one_is_412_and_a_missing_slot_is_404(
    client: TestClient, database: Database
) -> None:
    space = space_with_kpis(database)
    assert patch(client, space, 1, {"target": 1.0}, None).status_code == 428
    stale = patch(client, space, 1, {"target": 1.0}, '"9"')
    assert (stale.status_code, stale.json()["type"]) == (412, "/problems/content-changed")
    assert patch(client, space, 99, {"target": 1.0}).status_code == 404


def test_p73_rules_answer_422_with_a_pointer_on_the_field(client: TestClient, database: Database) -> None:
    space = space_with_kpis(database)
    cases = (
        ({"target": 101}, "/target"),
        ({"alarm_at": -1}, "/alarm_at"),
        ({"better": "higher", "target": 5, "alarm_at": 6}, "/alarm_at"),
        ({"weight_slot": 9}, "/weight_slot"),
        ({"unit": "Mbps"}, "/unit"),
        ({"agg": None}, "/agg"),
    )
    for body, pointer in cases:
        answer = patch(client, space, 1, body)
        assert answer.status_code == 422, body
        assert pointer in [e["pointer"] for e in answer.json()["errors"]], body
    assert patch(client, space, 3, {"agg": "ratio"}, '"1"').json()["errors"][0]["pointer"] == "/weight_slot"
    with database.admin() as admin:
        row = admin.execute(
            "SELECT version FROM kpi.definition WHERE workspace_id = %s AND slot = 1", (space.workspace,)
        )
        assert row.fetchone() == (1,)


def test_a_limit_change_bumps_the_version_audits_and_empties_a_limit(
    client: TestClient, database: Database
) -> None:
    space = space_with_kpis(database)
    done = patch(client, space, 2, {"target": 99.5, "alarm_at": 96})
    assert (done.status_code, done.headers["ETag"]) == (200, '"2"')
    assert (done.json()["target"], done.json()["alarm_at"], done.json()["version"]) == (99.5, 96.0, 2)
    cleared = patch(client, space, 2, {"target": None, "alarm_at": None}, '"2"').json()
    assert (cleared["target"], cleared["alarm_at"], cleared["version"]) == (None, None, 3)
    same = patch(client, space, 2, {"target": None}, '"3"')
    assert (same.status_code, same.json()["version"], same.headers["ETag"]) == (200, 3, '"3"')
    with database.admin() as admin:
        assert audit_actions(admin, space.workspace).count("kpi.updated") == 2
        jobs = admin.execute("SELECT count(*) FROM core.job WHERE workspace_id = %s", (space.workspace,))
        assert jobs.fetchone() == (0,)


def test_a_formula_change_enqueues_one_recompute_and_a_replay_does_nothing_twice(
    client: TestClient, database: Database
) -> None:
    space = space_with_kpis(database)
    headers = {**space.admin, "Idempotency-Key": "same-key", "If-Match": '"1"'}
    body = {"agg": "mean", "weight_slot": None}
    first = client.patch(f"{base(space)}/kpis/1", json=body, headers=headers)
    again = client.patch(f"{base(space)}/kpis/1", json=body, headers=headers)
    assert (first.status_code, again.status_code, again.headers["Idempotent-Replayed"]) == (200, 200, "true")
    assert again.json() == first.json()
    assert first.json()["version"] == 2
    with database.admin() as admin:
        row = admin.execute(
            "SELECT kind, payload, dedupe_key FROM core.job WHERE workspace_id = %s", (space.workspace,)
        ).fetchall()
        assert [(r[0], r[1], str(r[2]).split(":", 1)[1]) for r in row] == [
            ("map_recompute", {"slot": 1, "version": 2}, "map_recompute:1:2")
        ]
        assert audit_actions(admin, space.workspace).count("kpi.updated") == 1


# Database tests for the catalogue routes: reads, capabilities, workspaces, P73's rules and the recompute.
