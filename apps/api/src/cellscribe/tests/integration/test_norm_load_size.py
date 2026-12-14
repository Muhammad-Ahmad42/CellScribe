import asyncio
import os
import time
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import UUID

import pytest
from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import DateTime, Integer, SmallInteger, Text

from cellscribe.core.tenancy import open_transaction
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.norm_tools import (
    count_rows,
    csv_of,
    days_ago,
    file_outcome,
    load_file,
    new_feed,
    text_day,
)

pytestmark = pytest.mark.integration
CELLS = 5_000
CHUNK = 5_000
SLOTS = list(range(1, 11))
HEADER = (
    "Date,Cell Name,Cell Availability (%),RRC Setup Success Rate (%),RRC Setup Successes,RRC Setup Attempts"
)
MERGE = text(
    "INSERT INTO kpi.loadtest_hourly AS t (workspace_id, cell_id, period_start, val) "
    "SELECT core.current_workspace(), v.cell, v.start, CAST(v.val AS real[]) "
    "FROM unnest(:cells, :starts, :vals) AS v(cell, start, val) "
    "ON CONFLICT (workspace_id, cell_id, period_start) "
    "DO UPDATE SET val = kpi.merge_slots(t.val, EXCLUDED.val, :slots)"
).bindparams(
    bindparam("cells", type_=ARRAY(Integer())),
    bindparam("starts", type_=ARRAY(DateTime(timezone=True))),
    bindparam("vals", type_=ARRAY(Text())),
    bindparam("slots", type_=ARRAY(SmallInteger())),
)


SETUP = (
    "CREATE TABLE kpi.loadtest_hourly (workspace_id uuid NOT NULL, cell_id integer NOT NULL, "
    "period_start timestamptz NOT NULL, val real[] NOT NULL, "
    "PRIMARY KEY (workspace_id, cell_id, period_start))",
    "ALTER TABLE kpi.loadtest_hourly ENABLE ROW LEVEL SECURITY",
    "ALTER TABLE kpi.loadtest_hourly FORCE ROW LEVEL SECURITY",
    "CREATE POLICY tenant ON kpi.loadtest_hourly TO cs_app USING (workspace_id = core.current_workspace()) "
    "WITH CHECK (workspace_id = core.current_workspace())",
    "GRANT SELECT, INSERT, UPDATE ON kpi.loadtest_hourly TO cs_app",
)


def test_a_day_of_5000_cells_writes_in_under_120_seconds(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    rows = [f"{text_day(days_ago(1))},NR_{i:05d},99.5,98.0,98,100" for i in range(CELLS)]
    started = time.monotonic()
    file_id = load_file(database, feed, csv_of(*rows, header=HEADER))
    elapsed = time.monotonic() - started
    with database.admin() as admin:
        assert file_outcome(admin, file_id) == ("loaded", None)
        assert count_rows(admin, "cell_day", feed.workspace) == CELLS
        assert count_rows(admin, "load_row", feed.workspace) == CELLS
    assert elapsed < 120


async def write_day(database: Database, workspace: UUID, day: datetime) -> None:
    async with sessions(database) as pool, open_transaction(pool, workspace_id=workspace, user_id=None) as s:
        for hour in range(24):
            await write_hour(s, day + timedelta(hours=hour))


async def write_hour(session: AsyncSession, start: datetime) -> None:
    value = "{" + ",".join("1.5" for _ in SLOTS) + "}"
    for first in range(0, CELLS, CHUNK):
        cells = list(range(first + 1, min(first + CHUNK, CELLS) + 1))
        values = {
            "cells": cells,
            "starts": [start] * len(cells),
            "vals": [value] * len(cells),
            "slots": SLOTS,
        }
        await session.execute(MERGE, values)


@pytest.mark.skipif(os.environ.get("CELLSCRIBE_LOAD_TEST") != "1", reason="set CELLSCRIBE_LOAD_TEST=1")
def test_thirty_days_of_hourly_facts_at_5000_cells_write_one_day_at_a_time(database: Database) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        for statement in SETUP:
            admin.execute(statement)
    try:
        first = datetime.now(UTC).replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=30)
        started = time.monotonic()
        for offset in range(30):
            asyncio.run(write_day(database, workspace, first + timedelta(days=offset)))
        elapsed = time.monotonic() - started
        with database.admin() as admin:
            found = admin.execute("SELECT count(*) FROM kpi.loadtest_hourly").fetchone()
        assert found == (30 * 24 * CELLS,)
        assert elapsed < 3600
    finally:
        with database.admin() as admin:
            admin.execute("DROP TABLE kpi.loadtest_hourly")


# Tests the size of a load.
