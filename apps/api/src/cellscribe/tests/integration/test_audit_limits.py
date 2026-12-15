import asyncio
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.tests.integration.approval_tools import Desk, new_client, new_desk, registry
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import work_once
from cellscribe.tests.integration.sources_tools import headers_for

pytestmark = pytest.mark.integration

LIMIT = 10_000
BULK = (
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "SELECT %s, 'system', 'tool.bulk', 'bulk:' || n, '{}'::jsonb FROM generate_series(1, %s) n"
)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from new_client(database)


@pytest.fixture(scope="module")
def desk(database: Database) -> Desk:
    return new_desk(database)


def pass_checks(database: Database, root: Path) -> None:
    async def scenario() -> None:
        given = {STORAGE_SERVICE: LocalStorage(root)}
        while await work_once(database, registry(), services=given):
            pass

    asyncio.run(scenario())


def test_an_export_of_more_than_ten_thousand_events_is_a_422_that_names_the_limit(
    client: TestClient, database: Database, desk: Desk
) -> None:
    with database.admin() as admin:
        count = admin.execute(
            "SELECT count(*) FROM audit.event WHERE workspace_id = %s", (desk.scene.workspace,)
        ).fetchone()
        assert count is not None
        admin.execute(BULK, (desk.scene.workspace, LIMIT + 1 - int(str(count[0]))))
    refused = client.get(f"{desk.base}/audit/export", headers=desk.manager)
    assert refused.status_code == 422, refused.text[:200]
    assert refused.json()["type"] == "/problems/export-too-large"
    assert "10000" in refused.json()["detail"].replace(",", "").replace("_", "")


def test_a_second_check_within_ten_minutes_of_an_on_demand_one_is_a_429_with_retry_after(
    client: TestClient, database: Database, desk: Desk, tmp_path: Path
) -> None:
    admin_headers, _ = headers_for(database, desk.scene.workspace, "workspace_admin")
    first = client.post(f"{desk.base}/audit/verify", headers={**admin_headers, "Idempotency-Key": "limit-0"})
    assert first.status_code == 202, first.text
    pass_checks(database, tmp_path)
    answer = client.post(f"{desk.base}/audit/verify", headers={**admin_headers, "Idempotency-Key": "limit-1"})
    assert answer.status_code == 429, answer.text
    assert 1 <= int(answer.headers["retry-after"]) <= 601
    assert answer.json()["type"] == "/problems/rate-limited"


# The audit limits: an export past 10,000 events is refused, and a check too soon after another waits.
