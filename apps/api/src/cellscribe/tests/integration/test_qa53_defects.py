import base64
import json
from collections.abc import Iterator
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.results_tools import (
    KEY,
    Stage,
    add_cause,
    add_issue,
    add_run,
    add_signature,
    new_stage,
)

pytestmark = pytest.mark.integration
HUGE = 10**30
BAD_BODIES = [
    {"pos": -1},
    {"pos": 1.5},
    {"pos": True},
    {"pos": "1"},
    {"pos": None},
    [1, 2],
    {"pos": 1, "x": 1},
]


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


@pytest.fixture
def stage(database: Database) -> Iterator[Stage]:
    with database.admin() as admin:
        yield new_stage(database, admin)


def cursor_of(body: object) -> str:
    return base64.urlsafe_b64encode(json.dumps(body).encode()).decode().rstrip("=")


def url(stage: Stage, path: str) -> str:
    return f"/v1/workspaces/{stage.workspace}{path}"


def get(client: TestClient, stage: Stage, path: str) -> int:
    return client.get(url(stage, path), headers=stage.headers).status_code


@pytest.mark.parametrize("body", BAD_BODIES)
def test_qa53_e6_a_bad_issue_cursor_is_a_422(client: TestClient, stage: Stage, body: object) -> None:
    add_issue(stage, add_run(stage), stage.cells[0])
    assert get(client, stage, f"/issues?cursor={cursor_of(body)}") == 422


@pytest.mark.parametrize("raw", ["!!!", "%C3%A9", "e30", "bnVsbA", "W10"])
def test_qa53_e6_an_undecodable_issue_cursor_is_a_422(client: TestClient, stage: Stage, raw: str) -> None:
    assert get(client, stage, f"/issues?cursor={raw}") == 422


def test_qa53_e6_a_huge_issue_position_is_not_a_500(client: TestClient, stage: Stage) -> None:
    add_issue(stage, add_run(stage), stage.cells[0])
    assert get(client, stage, f"/issues?cursor={cursor_of({'pos': HUGE})}") in (200, 422)


def test_qa53_e6_a_huge_severity_in_an_episode_cursor_is_not_a_500(client: TestClient, stage: Stage) -> None:
    body = {"s": HUGE, "n": 1, "d": "2026-11-17", "id": str(uuid4())}
    path = f"/episodes?run_id={add_run(stage)}&cursor={cursor_of(body)}"
    assert get(client, stage, path) in (200, 422)


def test_qa53_e6_a_huge_cell_count_in_an_episode_cursor_is_not_a_500(
    client: TestClient, stage: Stage
) -> None:
    body = {"s": 1, "n": HUGE, "d": "2026-11-17", "id": str(uuid4())}
    path = f"/episodes?run_id={add_run(stage)}&cursor={cursor_of(body)}"
    assert get(client, stage, path) in (200, 422)


def test_qa53_d7_a_huge_rank_in_a_signature_issue_cursor_is_not_a_500(
    client: TestClient, stage: Stage
) -> None:
    body = {"day": "2026-11-17", "rank": HUGE, "id": str(uuid4())}
    path = f"/fault-signatures/{add_signature(stage, 'x2_fault')}/issues?cursor={cursor_of(body)}"
    assert get(client, stage, path) in (200, 422)


def test_qa53_d7_the_cursor_of_one_sort_is_not_a_500_under_another(client: TestClient, stage: Stage) -> None:
    add_signature(stage, "a_fault")
    add_signature(stage, "b_fault")
    first = client.get(url(stage, "/fault-signatures?limit=1&sort=name"), headers=stage.headers).json()
    path = f"/fault-signatures?sort=-fired_90d&cursor={first['next_cursor']}"
    assert get(client, stage, path) in (200, 422)


def test_qa53_d4_an_issue_of_a_retired_kpi_is_still_listed_and_readable(
    client: TestClient, stage: Stage, database: Database
) -> None:
    issue = add_issue(stage, add_run(stage), stage.cells[0])
    add_cause(stage, issue)
    with database.admin() as admin:
        admin.execute(
            "UPDATE kpi.definition SET retired_at = now() WHERE workspace_id = %s AND slot = 1",
            (stage.workspace,),
        )
    assert (get(client, stage, "/issues"), get(client, stage, f"/issues/{issue}")) == (200, 200)


# QA hunt for defects beyond the review list: bad and huge cursors, and an issue whose KPI was retired.
