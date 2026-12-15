import base64
import json
from collections.abc import Iterator
from datetime import UTC, datetime
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.runs_tools import DAY, OTHER, body, new_client, new_rig, start

pytestmark = pytest.mark.integration
TIED = datetime(2026, 12, 1, 6, 0, tzinfo=UTC)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from new_client(database)


def test_runs_a_tie_on_start_time_lists_the_later_day_first_and_pages_without_a_gap(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database, [DAY, OTHER])
    start(client, rig, body(OTHER, DAY))
    with database.admin() as admin:
        admin.execute("UPDATE analysis.run SET started_at = %s", (TIED,))
    first = client.get(f"{rig.base}/runs?limit=1", headers=rig.engineer).json()
    assert [each["day"] for each in first["data"]] == [DAY.isoformat()]
    second = client.get(f"{rig.base}/runs?limit=1&cursor={first['next_cursor']}", headers=rig.engineer).json()
    assert [each["day"] for each in second["data"]] == [OTHER.isoformat()]
    assert second["next_cursor"] is None
    whole = client.get(f"{rig.base}/runs", headers=rig.engineer).json()["data"]
    assert [each["day"] for each in whole] == [DAY.isoformat(), OTHER.isoformat()]


def test_runs_a_cursor_without_a_day_is_refused(client: TestClient, database: Database) -> None:
    rig = new_rig(database, [DAY])
    raw = json.dumps({"started_at": TIED.isoformat(), "id": str(UUID(int=0))}, separators=(",", ":"))
    old = base64.urlsafe_b64encode(raw.encode()).decode().rstrip("=")
    assert client.get(f"{rig.base}/runs?cursor={old}", headers=rig.engineer).status_code == 422


# Integration tests of listRuns' order: a tie on start time falls to the day, and the cursor carries it.
