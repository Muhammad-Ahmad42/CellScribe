from datetime import timedelta

import pytest

from cellscribe.modules.analysis import service
from cellscribe.modules.analysis.pipeline import intake_reads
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
from cellscribe.tests.integration.job_tools import job_row

pytestmark = pytest.mark.integration
DAY = today() - timedelta(days=2)


def test_analysis_the_hand_over_then_the_run_finds_ranks_and_finishes(database: Database) -> None:
    scene = build_scene(database, [DAY], {DAY: [0, 1, 2]})
    enqueue_handover(database, scene, DAY)
    drain(database)
    (run,) = runs_of(database, scene.workspace)
    assert run[2] == "done"
    assert run[3] == "day"
    issues = one(
        database,
        "SELECT cell_id, slot, rank, severity, not_enough_data, failed, attempts, users_missing, band_low "
        "FROM analysis.issue WHERE run_id = %s ORDER BY rank",
        (run[0],),
    )
    assert {row[0] for row in issues} == set(scene.cells[:3])
    assert [row[2] for row in issues] == list(range(1, 7))
    assert all(row[4] is False and row[8] is not None for row in issues)
    steps = dict(one(database, "SELECT key, state FROM analysis.run_step WHERE run_id = %s", (run[0],)))
    assert steps["read_files"] == "done"
    assert steps["rank_impact"] == "done"
    assert steps["write_notes"] == "done"
    keys = {
        row[0]
        for row in one(
            database, "SELECT dedupe_key FROM core.job WHERE workspace_id = %s", (scene.workspace,)
        )
    }
    assert f"{scene.workspace}:notify:run:{run[0]}" in keys
    audited = {
        row[0]
        for row in one(database, "SELECT action FROM audit.event WHERE workspace_id = %s", (scene.workspace,))
    }
    assert {"run.started", "run.finished"} <= audited
    events = one(
        database,
        "SELECT count(*) FROM core.event_outbox WHERE workspace_id = %s AND type = 'issue.created'",
        (scene.workspace,),
    )
    assert events[0][0] == 1


def test_analysis_a_second_load_of_a_queued_day_adds_no_run(database: Database) -> None:
    scene = build_scene(database, [DAY])
    enqueue_handover(database, scene, DAY)
    drain(database, 1)
    assert [row[2] for row in runs_of(database, scene.workspace)] == ["queued"]
    again = in_tx(database, scene.workspace, lambda s: service.day_run(s, DAY))
    assert again.state == "queued"
    assert len(runs_of(database, scene.workspace)) == 1


def test_analysis_the_hand_over_waits_while_a_load_is_checking(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:

    async def busy(*_: object) -> bool:
        return True

    monkeypatch.setattr(intake_reads, "checking_elsewhere", busy)
    scene = build_scene(database, [DAY])
    job = enqueue_handover(database, scene, DAY)
    drain(database)
    row = job_row(database, job)
    assert runs_of(database, scene.workspace) == []
    assert isinstance(row[1], timedelta)
    assert row[1] > timedelta(seconds=10)


def test_analysis_a_failed_load_gives_a_failed_run_that_is_not_retryable(database: Database) -> None:
    scene = build_scene(database, [DAY])
    with database.admin() as admin:
        admin.execute("UPDATE intake.load SET state = 'failed' WHERE workspace_id = %s", (scene.workspace,))
        admin.execute(
            "UPDATE intake.file SET state = 'failed', failure_code = 'format_not_recognised' "
            "WHERE workspace_id = %s",
            (scene.workspace,),
        )
    enqueue_handover(database, scene, DAY)
    drain(database)
    (run,) = runs_of(database, scene.workspace)
    assert run[2] == "failed"
    assert run[4] == "read_files"
    failure = one(
        database,
        "SELECT failure->>'code', state FROM analysis.run_step WHERE run_id = %s AND key = 'read_files'",
        (run[0],),
    )
    assert failure == [("file_unreadable", "failed")]
    later = one(
        database, "SELECT count(*) FROM analysis.run_step WHERE run_id = %s AND state = 'not_run'", (run[0],)
    )
    assert later[0][0] == 7
    with pytest.raises(Exception, match="cannot be retried"):
        in_tx(database, scene.workspace, lambda s: service.retry_run(s, run[0]))


# Integration tests of the analyse job: hand-over, run, deferral and a failed load.
