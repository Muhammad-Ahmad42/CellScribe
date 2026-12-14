import asyncio
from datetime import date, timedelta
from pathlib import Path
from uuid import UUID

import pytest

from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.modules.normalisation.baseline.jobs import KINDS
from cellscribe.modules.normalisation.service import baselines_for_day
from cellscribe.tests.integration.baseline_tools import Cols, add_cell, add_day, add_kpi, fill, stored
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace, work_once
from cellscribe.tests.integration.loads_tools import within

pytestmark = pytest.mark.integration
TODAY = date.today()
YESTERDAY = TODAY - timedelta(days=1)
ONE_TO_28: list[float | None] = [float(each) for each in range(1, 29)]


def setup(database: Database, agg: str = "mean") -> tuple[UUID, int]:
    workspace = new_workspace(database)
    with database.admin() as admin:
        add_kpi(admin, workspace, 1, "k1", agg)
        cell = add_cell(admin, workspace)
        fill(admin, (workspace, cell), YESTERDAY, ONE_TO_28)
        add_day(admin, (workspace, cell), TODAY, Cols(999.0))
        add_day(admin, (workspace, cell), YESTERDAY - timedelta(days=28), Cols(999.0))
    return workspace, cell


def test_norm_baseline_the_window_is_the_28_days_before_the_day(database: Database) -> None:
    workspace, cell = setup(database)
    found = within(database, workspace, lambda s: baselines_for_day(s, TODAY, [1]))
    band = found[(cell, 1)]
    assert (band.window_end, band.days_used) == (YESTERDAY, 28)
    assert band.median == pytest.approx(14.5)
    assert band.p10 == pytest.approx(3.7)
    assert band.p90 == pytest.approx(25.3)
    assert band.mad == pytest.approx(7.0)


def test_norm_baseline_outage_days_and_missing_values_are_left_out(database: Database) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        add_kpi(admin, workspace, 1, "k1")
        cell = add_cell(admin, workspace)
        for offset in range(1, 11):
            day = TODAY - timedelta(days=offset)
            add_day(admin, (workspace, cell), day, Cols(500.0, 1) if offset <= 3 else Cols(10.0))
        add_day(admin, (workspace, cell), TODAY - timedelta(days=11), Cols(None))
    band = within(database, workspace, lambda s: baselines_for_day(s, TODAY, [1]))[(cell, 1)]
    assert (band.days_used, band.median) == (7, 10.0)


def test_norm_baseline_availability_keeps_its_outage_days(database: Database) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        add_kpi(admin, workspace, 1, "avail", "availability")
        cell = add_cell(admin, workspace)
        add_day(admin, (workspace, cell), YESTERDAY, Cols(50.0, 1))
        add_day(admin, (workspace, cell), YESTERDAY - timedelta(days=1), Cols(100.0))
    band = within(database, workspace, lambda s: baselines_for_day(s, TODAY, [1]))[(cell, 1)]
    assert (band.days_used, band.median) == (2, 75.0)


def test_norm_baseline_the_zone_change_day_is_left_out(database: Database) -> None:
    workspace = new_workspace(database)
    changed = TODAY - timedelta(days=5)
    with database.admin() as admin:
        add_kpi(admin, workspace, 1, "k1")
        cell = add_cell(admin, workspace)
        fill(admin, (workspace, cell), YESTERDAY, [10.0] * 9)
        admin.execute(
            "INSERT INTO core.workspace_zone (workspace_id, time_zone, effective_on) VALUES (%s, 'UTC', %s)",
            (workspace, changed),
        )
    band = within(database, workspace, lambda s: baselines_for_day(s, TODAY, [1]))[(cell, 1)]
    assert band.days_used == 8


def test_norm_baseline_a_cell_without_days_comes_back_with_none_used(database: Database) -> None:
    workspace, cell = setup(database)
    with database.admin() as admin:
        empty = add_cell(admin, workspace)
    found = within(database, workspace, lambda s: baselines_for_day(s, TODAY, [1], [empty]))
    assert (found[(empty, 1)].days_used, found[(empty, 1)].median) == (0, None)
    assert (cell, 1) not in found
    with database.admin() as admin:
        assert stored(admin, workspace, empty) is None


def test_norm_baseline_only_a_newer_window_is_written(database: Database) -> None:
    workspace, cell = setup(database)
    within(database, workspace, lambda s: baselines_for_day(s, TODAY, [1]))
    with database.admin() as admin:
        first = stored(admin, workspace, cell)
    assert first is not None
    assert (first[0], first[1], first[6]) == (YESTERDAY, 28, None)
    older = within(database, workspace, lambda s: baselines_for_day(s, TODAY - timedelta(days=6), [1]))
    assert older[(cell, 1)].window_end == YESTERDAY - timedelta(days=6)
    with database.admin() as admin:
        assert stored(admin, workspace, cell) == first
    within(database, workspace, lambda s: baselines_for_day(s, TODAY + timedelta(days=1), [1]))
    with database.admin() as admin:
        newer = stored(admin, workspace, cell)
    assert newer is not None
    assert newer[0] == TODAY


def test_norm_baseline_the_job_computes_again_after_an_aggregation_change(
    database: Database, tmp_path: Path
) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        add_kpi(admin, workspace, 1, "k1", "mean")
        cell = add_cell(admin, workspace)
        add_day(admin, (workspace, cell), YESTERDAY, Cols(50.0, 1))
        add_day(admin, (workspace, cell), YESTERDAY - timedelta(days=1), Cols(100.0))
    key = scalar(
        database,
        "SELECT core.enqueue_job('baseline', CAST(:p AS jsonb), 'baseline:1:1', NULL)",
        {"p": '{"slot": 1}'},
        As(workspace=workspace),
    )
    assert isinstance(key, int)
    registry = JobRegistry()
    for kind in KINDS:
        registry.register(kind)
    assert asyncio.run(work_once(database, registry))
    with database.admin() as admin:
        first = stored(admin, workspace, cell)
        admin.execute("UPDATE kpi.definition SET agg = 'availability' WHERE workspace_id = %s", (workspace,))
    assert first is not None
    assert first[1] == 1
    scalar(
        database,
        "SELECT core.enqueue_job('baseline', CAST(:p AS jsonb), 'baseline:1:2', NULL)",
        {"p": '{"slot": 1}'},
        As(workspace=workspace),
    )
    assert asyncio.run(work_once(database, registry))
    with database.admin() as admin:
        after = stored(admin, workspace, cell)
    assert after is not None
    assert (after[1], after[2]) == (2, 75.0)


# Baselines against a real database: the window, left-out days, newer-only writes and the refresh job.
