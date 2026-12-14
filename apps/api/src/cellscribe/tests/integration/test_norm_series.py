from collections.abc import Iterator
from datetime import date, timedelta
from typing import Any

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.modules.normalisation.service import baselines_for_day
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.baseline_tools import Cols, add_cell, add_day, add_kpi, fill
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.loads_tools import within
from cellscribe.tests.integration.sources_tools import KEY, Space, headers_for, new_space

pytestmark = pytest.mark.integration
TODAY = date.today()
YESTERDAY = TODAY - timedelta(days=1)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def seeded(database: Database) -> tuple[Space, int]:
    space = new_space(database)
    with database.admin() as admin:
        add_kpi(admin, space.workspace, 1, "k1")
        cell = add_cell(admin, space.workspace)
        at = (space.workspace, cell)
        fill(admin, at, YESTERDAY - timedelta(days=3), [10.0 + each for each in range(26)])
        add_day(admin, at, YESTERDAY - timedelta(days=2), Cols(None, 0, 1))
        add_day(admin, at, YESTERDAY - timedelta(days=1), Cols(None, 1))
        add_day(admin, at, YESTERDAY, Cols(0.0))
    within(database, space.workspace, lambda s: baselines_for_day(s, TODAY, [1]))
    return space, cell


def ask(
    client: TestClient, space: Space, cell: int, query: str, headers: dict[str, str] | None = None
) -> httpx2.Response:
    path = f"/v1/workspaces/{space.workspace}/cells/{cell}/series?{query}"
    return client.get(path, headers=headers or space.engineer)


def errors_of(answer: httpx2.Response) -> list[tuple[str, str]]:
    body: dict[str, Any] = answer.json()
    return [(each["pointer"], each["detail"]) for each in body["errors"]]


def test_norm_series_reads_values_with_the_band_and_never_shows_a_missing_value_as_zero(
    client: TestClient, database: Database
) -> None:
    space, cell = seeded(database)
    first = YESTERDAY - timedelta(days=3)
    answer = ask(client, space, cell, f"kpi=k1&from={first}&to={TODAY}")
    assert answer.status_code == 200, answer.text
    body = answer.json()
    assert (body["cell_id"], body["kpi_code"], body["unit"], body["grain"]) == (cell, "k1", "%", "day")
    points = body["points"]
    assert [p["day"] for p in points] == [str(first + timedelta(days=n)) for n in range(5)]
    assert points[0]["value"] == 35.0
    assert points[0]["low"] is not None
    assert points[0]["high"] is not None
    assert (points[1]["value"], points[1]["missing_reason"]["code"]) == (None, "zero_division")
    assert (points[2]["value"], points[2]["missing_reason"]["code"]) == (None, "outage")
    assert (points[3]["value"], points[3]["missing_reason"]) == (0.0, None)
    assert (points[4]["value"], points[4]["missing_reason"]) == (None, None)
    assert (body["granularity"], body["baseline_window_days"], body["days_loaded"]) == ("daily", 26, 2)


def test_norm_series_refuses_what_the_contract_names_with_a_pointer_each(
    client: TestClient, database: Database
) -> None:
    space, cell = seeded(database)
    late = ask(client, space, cell, f"kpi=k1&from={TODAY}&to={YESTERDAY}")
    assert (late.status_code, [p for p, _ in errors_of(late)]) == (422, ["/from"])
    long = ask(client, space, cell, f"kpi=k1&from={TODAY - timedelta(days=366)}&to={TODAY}")
    assert [p for p, _ in errors_of(long)] == ["/to"]
    assert (
        ask(client, space, cell, f"kpi=k1&from={TODAY - timedelta(days=365)}&to={TODAY}").status_code == 200
    )
    unknown = ask(client, space, cell, f"kpi=nope&from={YESTERDAY}&to={TODAY}")
    assert errors_of(unknown) == [("/kpi", "This workspace has no KPI with the code nope.")]
    hour = ask(client, space, cell, f"kpi=k1&from={TODAY}&to={TODAY}&grain=hour")
    assert (hour.status_code, [p for p, _ in errors_of(hour)]) == (422, ["/grain"])
    assert hour.headers["content-type"].startswith("application/problem+json")


def test_norm_series_a_missing_or_malformed_query_is_a_validation_error(
    client: TestClient, database: Database
) -> None:
    space, cell = seeded(database)
    for query in (
        "from=2026-01-01&to=2026-01-02",
        "kpi=k1&from=x&to=2026-01-02",
        "kpi=K!&from=2026-01-01&to=2026-01-02",
    ):
        assert ask(client, space, cell, query).status_code == 422
    assert ask(client, space, cell, f"kpi=k1&from={TODAY}&to={TODAY}&grain=week").status_code == 422


def test_norm_series_needs_the_capability_and_stops_at_the_workspace(
    client: TestClient, database: Database
) -> None:
    space, cell = seeded(database)
    other = new_space(database)
    query = f"kpi=k1&from={YESTERDAY}&to={TODAY}"
    field = headers_for(database, space.workspace, "field_engineer")[0]
    denied = ask(client, space, cell, query, field)
    assert denied.status_code == 403
    assert denied.json()["required_roles"]
    assert ask(client, other, cell, query, other.admin).status_code == 404
    assert ask(client, space, cell, query, other.admin).status_code == 404
    assert ask(client, space, cell + 1000, query).status_code == 404


# Tests getCellSeries: values, band, missing reasons, its 422s, the capability and the workspace wall.
