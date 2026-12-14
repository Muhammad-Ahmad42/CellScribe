import json
from collections.abc import Iterator
from datetime import timedelta
from typing import Any
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.sources_tools import KEY, Space, add_file, new_space

pytestmark = pytest.mark.integration

STORED = {
    "id": str(uuid7()),
    "draft": False,
    "state": "problems",
    "step": None,
    "started_at": "2026-12-11T06:40:00Z",
    "finished_at": "2026-12-11T06:40:20Z",
    "file_name": "KPI.xlsx",
    "columns_found": 16,
    "columns_mapped": 14,
    "rows_read": 100,
    "rows_rejected": 0,
    "cells": 5,
    "days": None,
    "reason": None,
}


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def page(client: TestClient, space: Space) -> dict[str, Any]:
    answer = client.get(f"/v1/workspaces/{space.workspace}/sources", headers=space.admin)
    assert answer.status_code == 200, answer.text
    found: dict[str, Any] = answer.json()
    return found


def add_load(admin: Admin, space: Space, file_id: UUID, unmapped: int) -> None:
    admin.execute(
        "INSERT INTO intake.load "
        "(id, workspace_id, file_id, source_id, state, columns_unmapped, finished_at) "
        "SELECT %s, workspace_id, id, source_id, 'loaded', %s, now() FROM intake.file WHERE id = %s",
        (uuid7(), unmapped, file_id),
    )


def test_a_file_loaded_with_columns_unmapped_shows_partial_and_a_full_one_loaded(
    client: TestClient, database: Database
) -> None:
    space = new_space(database)
    with database.admin() as admin:
        add_load(admin, space, add_file(admin, space, space.mailbox_source, timedelta(hours=1)), 2)
    assert page(client, space)["data"][0]["last_file"]["state"] == "partial"
    with database.admin() as admin:
        add_load(admin, space, add_file(admin, space, space.mailbox_source, timedelta(minutes=5)), 0)
    shown = page(client, space)
    assert shown["data"][0]["last_file"]["state"] == "loaded"
    assert shown["stale"] is None


def test_the_page_is_stale_past_the_workspace_limit_and_not_before(
    client: TestClient, database: Database
) -> None:
    space = new_space(database)
    with database.admin() as admin:
        add_load(admin, space, add_file(admin, space, space.mailbox_source, timedelta(hours=30)), 0)
        admin.execute(
            "UPDATE intake.source SET usual_arrival = '06:00' WHERE id = %s", (space.mailbox_source,)
        )
    mark = page(client, space)["stale"]
    assert mark["usual_at"] == "06:00"
    assert mark["last_file_at"]
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.workspace SET settings = settings || '{\"stale_after_hours\": 48}' WHERE id = %s",
            (space.workspace,),
        )
    assert page(client, space)["stale"] is None


def test_the_last_test_is_read_from_the_source_row(client: TestClient, database: Database) -> None:
    space = new_space(database)
    assert page(client, space)["data"][0]["last_test"] is None
    with database.admin() as admin:
        admin.execute(
            "UPDATE intake.source SET last_test = %s WHERE id = %s",
            (json.dumps(STORED), space.mailbox_source),
        )
    shown = page(client, space)["data"][0]["last_test"]
    assert (shown["state"], shown["columns_mapped"]) == ("problems", 14)


# The sources list's partial file state, stale mark and last test against a real database.
