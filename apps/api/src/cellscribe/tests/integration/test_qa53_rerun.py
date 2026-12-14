from datetime import timedelta

import pytest

from cellscribe.core.problems import ProblemError
from cellscribe.modules.analysis import service
from cellscribe.modules.analysis.service import NewRun, RunScope
from cellscribe.tests.integration.analysis_tools import (
    build_scene,
    drain,
    enqueue_handover,
    in_tx,
    one,
    runs_of,
    today,
)
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration
NEW = today() - timedelta(days=2)
OLD = today() - timedelta(days=12)
BASELINES = (
    "SELECT cell_id, slot, window_end, days_used, median, p10, p90, mad FROM kpi.baseline "
    "WHERE workspace_id = %s ORDER BY cell_id, slot"
)


def test_qa53_e6_rerunning_an_old_day_leaves_todays_baseline_unchanged(database: Database) -> None:
    scene = build_scene(database, [OLD, NEW], {NEW: [0, 1], OLD: [2]})
    enqueue_handover(database, scene, NEW)
    drain(database)
    before = one(database, BASELINES, (scene.workspace,))
    assert before
    assert {row[2] for row in before} == {NEW - timedelta(days=1)}
    enqueue_handover(database, scene, OLD)
    drain(database)
    assert one(database, BASELINES, (scene.workspace,)) == before
    states = {row[1]: row[2] for row in runs_of(database, scene.workspace)}
    assert states == {OLD: "done", NEW: "done"}


def test_qa53_e6_the_old_days_issues_use_the_old_days_own_normal(database: Database) -> None:
    scene = build_scene(database, [OLD, NEW], {NEW: [0], OLD: [2]})
    enqueue_handover(database, scene, NEW)
    drain(database)
    enqueue_handover(database, scene, OLD)
    drain(database)
    old = one(
        database,
        "SELECT i.cell_id, i.baseline_days FROM analysis.issue i JOIN analysis.run r ON r.id = i.run_id "
        "WHERE i.workspace_id = %s AND r.day = %s",
        (scene.workspace, OLD),
    )
    assert {row[0] for row in old} == {scene.cells[2]}
    assert all(row[1] >= 14 for row in old)


def test_qa53_e5_a_superseded_run_refuses_cancel_and_retry_with_a_409(database: Database) -> None:
    scene = build_scene(database, [NEW])
    made = in_tx(database, scene.workspace, lambda s: service.create_runs(s, [NewRun(NEW, RunScope())]))
    run = made[0].run_id
    with database.admin() as admin:
        admin.execute("UPDATE analysis.run SET state = 'superseded' WHERE id = %s", (run,))
    with pytest.raises(ProblemError) as stopped:
        in_tx(database, scene.workspace, lambda s: service.cancel_run(s, run))
    with pytest.raises(ProblemError) as retried:
        in_tx(database, scene.workspace, lambda s: service.retry_run(s, run))
    assert (stopped.value.kind.status, retried.value.kind.status) == (409, 409)


# QA for the re-run rule of batch 5.3: an old day analysed after a newer one never moves the stored normal.
