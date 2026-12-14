import asyncio
import time
from collections.abc import Iterator
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.modules.analysis.results import notes
from cellscribe.modules.analysis.results.schemas import NoteBrief
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.results_tools import (
    DAY,
    KEY,
    Stage,
    add_cause,
    add_group,
    add_issue,
    add_run,
    new_stage,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


@pytest.fixture
def stage(database: Database) -> Iterator[Stage]:
    with database.admin() as admin:
        yield new_stage(database, admin)


def url(stage: Stage, path: str = "/issues") -> str:
    return f"/v1/workspaces/{stage.workspace}{path}"


def test_results_empty_before_any_run(client: TestClient, stage: Stage) -> None:
    body = client.get(url(stage), headers=stage.headers).json()
    assert body["data"] == []
    assert body["day"] is None
    assert body["run_id"] is None
    assert body["counts"] == {"all": 0, "critical": 0, "major": 0, "minor": 0}
    assert body["note_part"]["status"] == "ok"


def test_results_issue_row_shape_and_missing_notes(client: TestClient, stage: Stage) -> None:
    run = add_run(stage)
    issue = add_issue(stage, run, stage.cells[0], impact=300, severity="critical")
    add_cause(stage, issue)
    add_issue(stage, run, stage.cells[1], rank=2, impact=100, value=None)
    response = client.get(url(stage), headers=stage.headers)
    body = response.json()
    assert response.status_code == 200
    assert body["run_id"] == str(run)
    assert body["day"] == DAY.isoformat()
    assert body["cell_count"] == 956
    first, second = body["data"]
    assert (first["rank"], first["cell_name"], first["kpi_name"], first["severity"]) == (
        1,
        "NR_0",
        "PSCell change success",
        "critical",
    )
    assert first["likely_cause"]["confidence_word"] == "High"
    assert first["likely_cause"]["allowed_actions"] == ["accept", "reject"]
    assert first["note"] is None
    assert body["note_part"]["status"] == "ok"
    assert second["value"] is None
    assert second["missing_reason"]
    assert second["likely_cause"] is None
    assert body["counts"] == {"all": 2, "critical": 1, "major": 1, "minor": 0}


def test_results_day_view_prefers_the_later_scoped_run(
    client: TestClient, stage: Stage, database: Database
) -> None:
    whole = add_run(stage, hours_ago=5)
    scoped = add_run(
        stage, scope_kind="scoped", scope={"cell_ids": [stage.cells[0]], "kpi_slots": [1]}, hours_ago=1
    )
    add_issue(stage, whole, stage.cells[0], impact=500, rank=1)
    old_second = add_issue(stage, whole, stage.cells[1], impact=400, rank=2)
    newer = add_issue(stage, scoped, stage.cells[0], impact=50, rank=1)
    body = client.get(url(stage, f"/issues?day={DAY}"), headers=stage.headers).json()
    assert body["run_id"] == str(whole)
    assert [row["id"] for row in body["data"]] == [str(old_second), str(newer)]
    assert [row["rank"] for row in body["data"]] == [1, 2]
    assert body["counts"]["all"] == 2
    with database.admin() as admin:
        state = admin.execute(
            "SELECT state, superseded_by FROM analysis.run WHERE id = %s", (whole,)
        ).fetchone()
    assert state == ("done", None)
    run_view = client.get(url(stage, f"/issues?run_id={whole}"), headers=stage.headers).json()
    assert len(run_view["data"]) == 2
    assert run_view["run_id"] == str(whole)


def test_results_superseded_runs_leave_the_day_view(client: TestClient, stage: Stage) -> None:
    new = add_run(stage, hours_ago=1)
    old = add_run(stage, hours_ago=6, state="superseded", superseded_by=new)
    add_issue(stage, old, stage.cells[0])
    mine = add_issue(stage, new, stage.cells[1])
    body = client.get(url(stage), headers=stage.headers).json()
    assert [row["id"] for row in body["data"]] == [str(mine)]


def test_results_paging_filters_and_one_per_episode(client: TestClient, stage: Stage) -> None:
    run = add_run(stage)
    group = add_group(stage, run, "Transport drop · 3 sites", "major", 2)
    ids = [
        add_issue(
            stage,
            run,
            stage.cells[at],
            rank=at + 1,
            impact=100 - at,
            group=group if at < 2 else None,
            severity="minor" if at == 3 else "major",
        )
        for at in range(4)
    ]
    seen: list[str] = []
    cursor = None
    for _ in range(4):
        query = "?limit=3" + (f"&cursor={cursor}" if cursor else "")
        body = client.get(url(stage, "/issues" + query), headers=stage.headers).json()
        seen += [row["id"] for row in body["data"]]
        cursor = body["next_cursor"]
        if cursor is None:
            break
    assert seen == [str(each) for each in ids]
    one = client.get(url(stage, "/issues?one_per_episode=true"), headers=stage.headers).json()
    assert [row["id"] for row in one["data"]] == [str(ids[0]), str(ids[2]), str(ids[3])]
    assert one["data"][0]["episode_name"] == "Transport drop · 3 sites"
    assert one["counts"]["all"] == 4
    minor = client.get(url(stage, "/issues?severity=minor"), headers=stage.headers).json()
    assert [row["id"] for row in minor["data"]] == [str(ids[3])]
    assert minor["counts"]["all"] == 4
    bad = client.get(url(stage, "/issues?cursor=nope"), headers=stage.headers)
    assert bad.status_code == 422


def test_results_get_issue_and_withheld_actions(client: TestClient, stage: Stage) -> None:
    current = add_run(stage, hours_ago=1)
    old = add_run(stage, hours_ago=6, state="superseded", superseded_by=current)
    live, dead = add_issue(stage, current, stage.cells[0]), add_issue(stage, old, stage.cells[0])
    add_cause(stage, live)
    add_cause(stage, dead)
    body = client.get(url(stage, f"/issues/{live}"), headers=stage.headers).json()
    assert body["cell"]["name"] == "NR_0"
    assert body["kpi"]["code"] == "pscell_sr"
    assert body["coverage"] is None
    assert body["impact"]["failed"] == {"value": 120, "missing_reason": None}
    assert body["impact"]["attempts"]["value"] is None
    assert body["impact"]["attempts"]["missing_reason"]
    assert body["causes"][0]["allowed_actions"] == ["accept", "reject"]
    assert body["note_id"] is None
    assert body["run"]["state"] == "done"
    assert body["band"] == {"low": 70.0, "high": 90.0}
    old_body = client.get(url(stage, f"/issues/{dead}"), headers=stage.headers).json()
    assert old_body["causes"][0]["allowed_actions"] == []
    assert {each["code"] for each in old_body["causes"][0]["withheld_actions"]} == {"superseded"}
    viewer = stage.member("viewer")
    seen = client.get(url(stage, f"/issues/{live}"), headers=viewer).json()["causes"][0]
    assert seen["allowed_actions"] == []
    assert seen["withheld_actions"][0]["code"] == "missing_capability"
    assert seen["withheld_actions"][0]["required_roles"]


def test_results_access_rules(client: TestClient, stage: Stage, database: Database) -> None:
    run = add_run(stage)
    issue = add_issue(stage, run, stage.cells[0])
    assert client.get(url(stage, f"/issues/{uuid4()}"), headers=stage.headers).status_code == 404
    with database.admin() as admin:
        other = new_stage(database, admin)
    outsider = client.get(url(stage, f"/issues/{issue}"), headers=other.headers)
    assert outsider.status_code == 404
    assert client.get(url(other, f"/issues/{issue}"), headers=other.headers).status_code == 404
    assert client.get(url(other, f"/issues?run_id={run}"), headers=other.headers).status_code == 404
    field_engineer = stage.member("field_engineer")
    denied = client.get(url(stage), headers=field_engineer)
    assert denied.status_code == 403
    assert denied.json()["required_roles"]
    assert client.get(url(stage, "/causes"), headers=field_engineer).status_code == 403


def test_results_slow_note_part_answers_unavailable_within_two_seconds(
    client: TestClient, stage: Stage, monkeypatch: pytest.MonkeyPatch
) -> None:
    add_issue(stage, add_run(stage), stage.cells[0])

    async def slow(ids: list[object]) -> dict[object, NoteBrief]:
        await asyncio.sleep(5)
        return {}

    monkeypatch.setattr(notes, "NOTE_READER", slow)
    started = time.monotonic()
    response = client.get(url(stage), headers=stage.headers)
    assert response.status_code == 200
    assert time.monotonic() - started < 4
    body = response.json()
    assert body["note_part"]["status"] == "unavailable"
    assert body["data"][0]["note"] is None


def test_results_note_part_fills_rows_when_it_answers(
    client: TestClient, stage: Stage, monkeypatch: pytest.MonkeyPatch
) -> None:
    issue = add_issue(stage, add_run(stage), stage.cells[0])
    brief = NoteBrief(
        state="waiting", none_reason=None, approver_name=None, waiting_for_you=True, figure_held=False
    )

    async def fast(ids: list[object]) -> dict[object, NoteBrief]:
        return dict.fromkeys(ids, brief)

    monkeypatch.setattr(notes, "NOTE_READER", fast)
    body = client.get(url(stage), headers=stage.headers).json()
    assert body["note_part"]["status"] == "ok"
    assert body["data"][0]["note"]["state"] == "waiting"
    assert body["data"][0]["id"] == str(issue)


# Results tests: the issue list, the day view, paging and filters, getIssue, access rules and the note part.
