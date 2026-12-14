from datetime import date, timedelta
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.core.problems import ProblemError
from cellscribe.modules.analysis import service
from cellscribe.modules.analysis.service import FinishResult, NewRun, RunScope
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
from cellscribe.tests.integration.job_tools import change_job

pytestmark = pytest.mark.integration
DAY = today() - timedelta(days=2)
WHOLE = RunScope(trigger="manual")


def make(database: Database, workspace: UUID, scope: RunScope = WHOLE, day: date = DAY) -> tuple[UUID, int]:
    made = in_tx(database, workspace, lambda s: service.create_runs(s, [NewRun(day, scope)]))
    return (made[0].run_id, made[0].job_id)


def force(database: Database, run: UUID, state: str) -> None:
    with database.admin() as admin:
        admin.execute("UPDATE analysis.run SET state = %s WHERE id = %s", (state, run))


def finish(database: Database, workspace: UUID, run: UUID) -> FinishResult:
    return in_tx(database, workspace, lambda s: service.finish_run(s, run))


def state_of(database: Database, run: UUID) -> tuple[object, ...]:
    return one(database, "SELECT state, superseded_by FROM analysis.run WHERE id = %s", (run,))[0]


def test_analysis_a_run_that_finishes_behind_a_later_whole_day_run_is_superseded_at_once(
    database: Database,
) -> None:
    scene = build_scene(database, [DAY])
    older, _ = make(database, scene.workspace)
    newer, _ = make(database, scene.workspace)
    force(database, older, "running")
    force(database, newer, "running")
    assert finish(database, scene.workspace, newer).state == "done"
    assert finish(database, scene.workspace, older).state == "superseded"
    assert state_of(database, older) == ("superseded", newer)
    assert state_of(database, newer) == ("done", None)


def test_analysis_a_whole_day_run_supersedes_the_earlier_finished_runs(database: Database) -> None:
    scene = build_scene(database, [DAY])
    older, _ = make(database, scene.workspace)
    scoped, _ = make(database, scene.workspace, RunScope(cells_kind="list", cell_ids=(scene.cells[0],)))
    newer, _ = make(database, scene.workspace)
    for each in (older, scoped, newer):
        force(database, each, "running")
    finish(database, scene.workspace, older)
    finish(database, scene.workspace, scoped)
    assert state_of(database, older)[0] == "done"
    assert state_of(database, scoped)[0] == "done"
    finish(database, scene.workspace, newer)
    assert state_of(database, older) == ("superseded", newer)
    assert state_of(database, scoped) == ("superseded", newer)
    assert one(database, "SELECT scope_kind FROM analysis.run WHERE id = %s", (scoped,)) == [("scoped",)]


def test_analysis_a_scoped_run_never_supersedes(database: Database) -> None:
    scene = build_scene(database, [DAY])
    whole, _ = make(database, scene.workspace)
    scoped, _ = make(database, scene.workspace, RunScope(cells_kind="list", kpi_slots=(1,), cell_ids=(1,)))
    force(database, whole, "running")
    finish(database, scene.workspace, whole)
    force(database, scoped, "running")
    finish(database, scene.workspace, scoped)
    assert state_of(database, whole) == ("done", None)


def test_analysis_cancel_of_a_queued_run_is_at_once_and_its_job_ends(database: Database) -> None:
    scene = build_scene(database, [DAY])
    run, _ = make(database, scene.workspace)
    assert in_tx(database, scene.workspace, lambda s: service.cancel_run(s, run)).state == "cancelled"
    drain(database)
    assert state_of(database, run)[0] == "cancelled"
    with pytest.raises(ProblemError):
        in_tx(database, scene.workspace, lambda s: service.cancel_run(s, run))


def test_analysis_cancel_of_a_running_run_stops_it_and_deletes_its_results(database: Database) -> None:
    scene = build_scene(database, [DAY])
    run, _ = make(database, scene.workspace)
    force(database, run, "running")
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO analysis.issue (id, workspace_id, run_id, cell_id, slot, day, impact, rank, "
            "severity) "
            "VALUES (%s, %s, %s, %s, 1, %s, 1, 1, 'major')",
            (uuid7(), scene.workspace, run, scene.cells[0], DAY),
        )
    assert in_tx(database, scene.workspace, lambda s: service.cancel_run(s, run)).state == "stopping"
    assert state_of(database, run)[0] == "stopping"
    drain(database)
    assert state_of(database, run)[0] == "cancelled"
    assert one(database, "SELECT count(*) FROM analysis.issue WHERE run_id = %s", (run,)) == [(0,)]
    states = {
        row[0] for row in one(database, "SELECT state FROM analysis.run_step WHERE run_id = %s", (run,))
    }
    assert states in ({"not_run", "waiting"}, {"not_run"})


def test_analysis_a_job_that_dies_leaves_a_failed_run_that_can_be_retried(database: Database) -> None:
    scene = build_scene(database, [DAY])
    run, job = make(database, scene.workspace, day=DAY - timedelta(days=9))
    for _ in range(5):
        drain(database, 1)
        change_job(database, job, "due")
    assert state_of(database, run)[0] == "failed"
    failed = one(
        database,
        "SELECT failure->>'code', failure->>'attempts' FROM analysis.run_step "
        "WHERE run_id = %s AND state = 'failed'",
        (run,),
    )
    assert failed == [("attempts_exhausted", "5")]
    dead = in_tx(database, scene.workspace, lambda s: service.dead_job_ids(s, [job]))
    assert dead == {job}
    in_tx(database, scene.workspace, lambda s: service.retry_run(s, run))
    assert state_of(database, run)[0] == "queued"


def test_analysis_a_dead_job_under_a_running_run_reads_as_dead_and_retries(database: Database) -> None:
    scene = build_scene(database, [DAY])
    run, job = make(database, scene.workspace)
    force(database, run, "running")
    with database.admin() as admin:
        admin.execute("UPDATE core.job SET failed_at = now(), attempts = max_attempts WHERE id = %s", (job,))
    assert in_tx(database, scene.workspace, lambda s: service.dead_job_ids(s, [job])) == {job}
    in_tx(database, scene.workspace, lambda s: service.retry_run(s, run))
    assert state_of(database, run)[0] == "queued"


def test_analysis_ensure_catalogue_twice_adds_nothing(database: Database) -> None:
    scene = build_scene(database, [DAY])
    for _ in range(2):
        in_tx(database, scene.workspace, service.ensure_catalogue)
    counts = one(
        database,
        "SELECT (SELECT count(*) FROM analysis.cause_type WHERE workspace_id = %s), "
        "(SELECT count(*) FROM analysis.fault_signature WHERE workspace_id = %s)",
        (scene.workspace, scene.workspace),
    )
    assert counts == [(12, 8)]


def test_analysis_episodes_link_across_days_and_close_when_the_issue_is_gone(database: Database) -> None:
    first, second, third = (today() - timedelta(days=n) for n in (5, 4, 3))
    bad = list(range(6))
    scene = build_scene(database, [first, second, third], {first: bad, second: bad})
    in_tx(database, scene.workspace, service.ensure_catalogue)
    for day in (first, second, third):
        enqueue_handover(database, scene, day)
        drain(database)
    states = [row[2] for row in runs_of(database, scene.workspace)]
    assert states == ["done", "done", "done"]
    episodes = one(
        database,
        "SELECT count(*), count(DISTINCT started_on), min(ended_on), max(ended_on), count(group_id) "
        "FROM analysis.episode WHERE workspace_id = %s",
        (scene.workspace,),
    )
    assert episodes[0][:4] == (12, 1, second, second)
    assert episodes[0][4] > 0
    linked = one(
        database,
        "SELECT count(DISTINCT episode_id) FROM analysis.issue WHERE workspace_id = %s AND day IN (%s, %s)",
        (scene.workspace, first, second),
    )
    assert linked == [(12,)]
    groups = one(
        database,
        "SELECT count(*), max(cell_count), max(family) FROM analysis.episode_group WHERE workspace_id = %s",
        (scene.workspace,),
    )
    assert groups[0][0] >= 2
    assert groups[0][1] == 6
    causes = one(
        database, "SELECT count(*), max(rank) FROM analysis.cause WHERE workspace_id = %s", (scene.workspace,)
    )
    assert causes[0][0] > 0
    assert causes[0][1] <= 3


# Integration tests of runs: supersede, cancel, a dead job, retry, the catalogue and episodes across days.
