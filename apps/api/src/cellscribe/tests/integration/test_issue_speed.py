import time
from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.issue_volume import KEY, Volume, build_volume

pytestmark = pytest.mark.integration
LIMIT_SECONDS = 2.0


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


@pytest.fixture(scope="module")
def volume(database: Database) -> Volume:
    return build_volume(database)


def timed(client: TestClient, volume: Volume, query: str) -> tuple[dict[str, Any], float]:
    started = time.perf_counter()
    answer = client.get(f"/v1/workspaces/{volume.workspace}/issues?{query}", headers=volume.headers)
    spent = time.perf_counter() - started
    assert answer.status_code == 200, answer.text
    body: dict[str, Any] = answer.json()
    return body, spent


def test_issue_speed_the_generated_day_is_realistic(volume: Volume) -> None:
    assert volume.cells == 3000
    assert volume.issues > 5000


def test_issue_speed_day_view_first_page_is_fast_and_capped(client: TestClient, volume: Volume) -> None:
    body, spent = timed(client, volume, f"day={volume.day}&limit=200")
    assert spent < LIMIT_SECONDS
    assert len(body["data"]) == 200
    assert body["next_cursor"] is not None
    assert body["counts"]["all"] > 5000
    assert [row["rank"] for row in body["data"]] == sorted(row["rank"] for row in body["data"])


def test_issue_speed_day_view_cursor_page_is_fast(client: TestClient, volume: Volume) -> None:
    first, _ = timed(client, volume, f"day={volume.day}&limit=200")
    body, spent = timed(client, volume, f"day={volume.day}&limit=200&cursor={first['next_cursor']}")
    assert spent < LIMIT_SECONDS
    assert len(body["data"]) == 200
    assert {row["id"] for row in body["data"]}.isdisjoint(row["id"] for row in first["data"])
    assert body["data"][0]["rank"] > first["data"][-1]["rank"]


def test_issue_speed_run_view_first_and_cursor_pages_are_fast(client: TestClient, volume: Volume) -> None:
    query = f"run_id={volume.whole}&limit=200"
    first, spent = timed(client, volume, query)
    assert spent < LIMIT_SECONDS
    assert len(first["data"]) == 200
    assert first["run_id"] == str(volume.whole)
    body, later = timed(client, volume, f"{query}&cursor={first['next_cursor']}")
    assert later < LIMIT_SECONDS
    assert len(body["data"]) == 200


def test_issue_speed_a_page_over_200_is_refused(client: TestClient, volume: Volume) -> None:
    answer = client.get(f"/v1/workspaces/{volume.workspace}/issues?limit=201", headers=volume.headers)
    assert answer.status_code == 422


def test_issue_speed_the_one_per_episode_view_is_fast(client: TestClient, volume: Volume) -> None:
    body, spent = timed(client, volume, f"day={volume.day}&limit=200&one_per_episode=true")
    assert spent < LIMIT_SECONDS
    assert len(body["data"]) <= 200


# Speed of the issue list on a generated day: the day view and one run, first and cursor pages, 2 s each.
