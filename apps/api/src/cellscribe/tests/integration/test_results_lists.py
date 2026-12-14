import asyncio
import time
from collections.abc import Iterator
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.composed_parts import compose_part
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.analysis.results import agent_tools
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.calls import As, run
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.results_tools import (
    DAY,
    KEY,
    Stage,
    add_cause,
    add_group,
    add_issue,
    add_run,
    add_signature,
    days_before,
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


def url(stage: Stage, path: str) -> str:
    return f"/v1/workspaces/{stage.workspace}{path}"


def test_results_episodes_order_and_cursor(client: TestClient, stage: Stage) -> None:
    run = add_run(stage)
    small = add_group(stage, run, "B", "major", 5)
    big = add_group(stage, run, "A", "major", 9)
    top = add_group(stage, run, "C", "critical", 2)
    for cell, group in ((stage.cells[0], small), (stage.cells[1], big), (stage.cells[2], top)):
        add_issue(stage, run, cell, group=group)
    first = client.get(url(stage, f"/episodes?run_id={run}&limit=2"), headers=stage.headers).json()
    assert [each["name"] for each in first["data"]] == ["C", "A"]
    second = client.get(
        url(stage, f"/episodes?run_id={run}&limit=2&cursor={first['next_cursor']}"), headers=stage.headers
    ).json()
    assert [each["name"] for each in second["data"]] == ["B"]
    assert second["next_cursor"] is None
    episode = first["data"][0]
    assert episode["start"] == DAY.isoformat()
    assert episode["kpi_short_names"] == ["PSCell change success"]
    assert episode["cause"] == {"family": "Transport", "confidence_pct": 82, "confidence_word": "High"}
    assert episode["spark"]["episode_from"] == DAY.isoformat()
    assert client.get(url(stage, f"/episodes?run_id={uuid4()}"), headers=stage.headers).status_code == 404
    assert client.get(url(stage, "/episodes"), headers=stage.headers).status_code == 422


def test_results_signature_counts_use_current_runs_and_count_a_cell_once(
    client: TestClient, stage: Stage
) -> None:
    signature = add_signature(stage, "x2_degradation")
    add_signature(stage, "power_loss", "power")
    current = add_run(stage, hours_ago=1)
    old = add_run(stage, hours_ago=8, state="superseded", superseded_by=current)
    earlier = add_run(stage, day=days_before(3))
    for cell, slot in ((0, 1), (0, 2), (1, 1)):
        add_cause(stage, add_issue(stage, current, stage.cells[cell], slot, rank=slot + cell), signature)
    add_cause(stage, add_issue(stage, old, stage.cells[2]), signature)
    add_cause(stage, add_issue(stage, earlier, stage.cells[0], day=days_before(3)), signature)
    body = client.get(url(stage, "/fault-signatures"), headers=stage.headers).json()
    by_code = {each["code"]: each for each in body["data"]}
    fired = by_code["x2_degradation"]
    assert (fired["fired_cells_today"], fired["fired_90d"], fired["last_fired_day"]) == (
        2,
        3,
        DAY.isoformat(),
    )
    assert fired["kpis"][0] == {
        "kpi_name": "PSCell change success",
        "condition": "More than 10 points below normal",
    }
    assert fired["kpis"][1]["condition"] == "Below 95%"
    assert by_code["power_loss"]["fired_cells_today"] == 0
    assert by_code["power_loss"]["last_fired_day"] is None
    assert next(each["code"] for each in body["data"]) == "x2_degradation"
    only = client.get(url(stage, "/fault-signatures?family=power&sort=name"), headers=stage.headers).json()
    assert [each["code"] for each in only["data"]] == ["power_loss"]
    page_signature_issues(client, stage, signature)


def page_signature_issues(client: TestClient, stage: Stage, signature: UUID) -> None:
    issues = client.get(
        url(stage, f"/fault-signatures/{signature}/issues?limit=2"), headers=stage.headers
    ).json()
    assert [each["day"] for each in issues["data"]] == [DAY.isoformat()] * 2
    assert issues["next_cursor"]
    rest = client.get(
        url(stage, f"/fault-signatures/{signature}/issues?limit=2&cursor={issues['next_cursor']}"),
        headers=stage.headers,
    ).json()
    assert [each["day"] for each in rest["data"]] == [DAY.isoformat(), days_before(3).isoformat()]


def test_results_signature_counts_are_not_zero_before_any_run(client: TestClient, stage: Stage) -> None:
    add_signature(stage, "x2_degradation")
    body = client.get(url(stage, "/fault-signatures"), headers=stage.headers).json()
    item = body["data"][0]
    assert item["fired_cells_today"] is None
    assert item["fired_90d"] is None
    assert item["counts_missing"]["code"] == "not_counted"
    assert (
        client.get(url(stage, f"/fault-signatures/{uuid4()}/issues"), headers=stage.headers).status_code
        == 404
    )


def test_results_signature_routes_need_both_capabilities(client: TestClient, stage: Stage) -> None:
    signature = add_signature(stage, "x2_degradation")
    field_engineer = stage.member("field_engineer")
    for path in ("/fault-signatures", f"/fault-signatures/{signature}/issues"):
        assert client.get(url(stage, path), headers=field_engineer).status_code == 403
    with_other = new_other(stage)
    assert client.get(url(stage, "/fault-signatures"), headers=with_other).status_code == 404


def new_other(stage: Stage) -> dict[str, str]:
    other = new_stage(stage.database, stage.admin)
    return other.headers


def test_results_causes_by_family_and_cursor(client: TestClient, stage: Stage) -> None:
    for code, family, position in (
        ("x2_link_fault", "transport", 1),
        ("missing_neighbour", "mobility", 1),
        ("sector_overload", "capacity", 2),
        ("high_load", "capacity", 1),
    ):
        stage.admin.execute(
            "INSERT INTO analysis.cause_type (id, workspace_id, code, family, name, position) "
            "VALUES (gen_random_uuid(), %s, %s, %s, %s, %s)",
            (stage.workspace, code, family, code.replace("_", " "), position),
        )
    stage.admin.execute(
        "INSERT INTO analysis.cause_type (id, workspace_id, code, family, name, retired_at) "
        "VALUES (gen_random_uuid(), %s, 'gone', 'power', 'gone', now())",
        (stage.workspace,),
    )
    body = client.get(url(stage, "/causes?limit=2"), headers=stage.headers).json()
    assert [each["code"] for each in body["data"]] == ["capacity", "mobility"]
    assert [item["code"] for item in body["data"][0]["causes"]] == ["high_load", "sector_overload"]
    rest = client.get(
        url(stage, f"/causes?limit=2&cursor={body['next_cursor']}"), headers=stage.headers
    ).json()
    assert [each["code"] for each in rest["data"]] == ["transport"]
    assert rest["next_cursor"] is None


def test_results_agent_tools_read_the_day_view(stage: Stage, database: Database) -> None:
    run_id = add_run(stage)
    first = add_issue(stage, run_id, stage.cells[0], impact=900, severity="critical")
    add_issue(stage, run_id, stage.cells[1], rank=2, impact=10)
    add_cause(stage, first)

    async def go() -> None:
        async with (
            sessions(database, "cs_app") as pool,
            open_transaction(pool, workspace_id=stage.workspace, user_id=None) as session,
        ):
            worst = await agent_tools.rank_worst_cells(session, DAY, 1)
            assert [(each.cell_name, each.rank) for each in worst] == [("NR_0", 1)]
            explained = await agent_tools.explain_cell(session, DAY, stage.cells[0])
            assert explained is not None
            assert explained.issues[0].top_cause is not None
            assert explained.issues[0].top_cause.confidence_pct == 82
            trend = await agent_tools.kpi_trend(session, stage.cells[0], 1, 5)
            assert len(trend) == 5
            assert trend[-1].day == DAY

    asyncio.run(go())
    assert run(database, "SELECT 1", who=As()) == [(1,)]


def test_results_a_slow_part_is_unavailable_after_two_seconds() -> None:
    async def slow() -> int:
        await asyncio.sleep(5)
        return 1

    started = time.monotonic()
    part = asyncio.run(compose_part("slow", slow, "trace-1"))
    assert part.status == "unavailable"
    assert part.value is None
    assert part.trace_id == "trace-1"
    assert 1.9 < time.monotonic() - started < 3.5


# Results tests: episodes, fault signatures and their counts, causes by family, agent tools, the 2 s part.
