import asyncio
import json
from datetime import date
from pathlib import Path
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.registry import JobKind, JobRegistry
from cellscribe.modules.intake import sweeps
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.intake_tools import ENQUEUE
from cellscribe.tests.integration.job_tools import enqueue_platform, new_workspace, work_once
from cellscribe.tests.integration.loads_tools import jobs_with_key, load_rows, new_file

pytestmark = pytest.mark.integration

LONG_AGO = date(2026, 1, 5)


def registry(*names: str) -> JobRegistry:
    found = JobRegistry()
    for kind in sweeps.KINDS:
        if kind.name in names:
            found.register(JobKind(kind.name, kind.scope, kind.handler, kind.label, steps=kind.steps))
    return found


def enqueue(database: Database, workspace: UUID, kind: str, payload: dict[str, object], key: str) -> None:
    params = {"k": kind, "p": json.dumps(payload), "d": key}
    assert isinstance(scalar(database, ENQUEUE, params, As(workspace=workspace)), int)


def source_of(admin: Admin, workspace: UUID, arrival: str | None = "06:00") -> UUID:
    admin.execute("UPDATE intake.source SET usual_arrival = %s WHERE workspace_id = %s", (arrival, workspace))
    row = admin.execute("SELECT id FROM intake.source WHERE workspace_id = %s", (workspace,)).fetchone()
    assert row is not None
    return UUID(str(row[0]))


def check(database: Database, workspace: UUID, source: UUID, day: date, key: str) -> None:
    payload: dict[str, object] = {"source_id": str(source), "day": day.isoformat()}
    enqueue(database, workspace, "expected_report_check", payload, key)
    assert asyncio.run(work_once(database, registry("expected_report_check")))


def test_a_missing_report_enqueues_one_report_late_notify_however_often_it_is_checked(
    database: Database, tmp_path: Path
) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        new_file(admin, tmp_path, workspace, "late")
        source = source_of(admin, workspace)
    check(database, workspace, source, LONG_AGO, "check-1")
    check(database, workspace, source, LONG_AGO, "check-2")
    key = f"notify:report_late:{source}:{LONG_AGO.isoformat()}"
    with database.admin() as admin:
        assert jobs_with_key(admin, key) == 1
        payload = admin.execute(
            "SELECT payload FROM core.job WHERE workspace_id = %s AND kind = 'notify'", (workspace,)
        ).fetchone()
    assert payload == ({"source_id": str(source), "day": "2026-01-05", "event": "report_late"},)


def test_no_notify_when_the_file_came_the_source_is_paused_or_has_no_usual_arrival(
    database: Database, tmp_path: Path
) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        new_file(admin, tmp_path, workspace, "arrived")
        source = source_of(admin, workspace)
    check(database, workspace, source, date.today(), "came")
    with database.admin() as admin:
        admin.execute("UPDATE intake.source SET paused_at = now() WHERE id = %s", (source,))
    check(database, workspace, source, LONG_AGO, "paused")
    with database.admin() as admin:
        admin.execute(
            "UPDATE intake.source SET paused_at = NULL, usual_arrival = NULL WHERE id = %s", (source,)
        )
    check(database, workspace, source, LONG_AGO, "no-arrival")
    with database.admin() as admin:
        assert (
            admin.execute(
                "SELECT 1 FROM core.job WHERE kind = 'notify' AND workspace_id = %s", (workspace,)
            ).fetchall()
            == []
        )


def test_a_dead_lettered_load_settles_its_file_once_with_one_parse_failed_notify(
    database: Database, tmp_path: Path
) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        upload = new_file(admin, tmp_path, workspace, "dead")
        load = uuid7()
        admin.execute(
            "INSERT INTO intake.load (id, workspace_id, file_id, source_id) "
            "SELECT %s, workspace_id, id, source_id FROM intake.file WHERE id = %s",
            (load, upload.file_id),
        )
        job = admin.execute(
            "INSERT INTO core.job (workspace_id, kind, payload, dedupe_key, failed_at) "
            "VALUES (%s, 'load', %s, %s, now()) RETURNING id",
            (workspace, json.dumps({"file_id": str(upload.file_id)}), f"load:{upload.file_id}"),
        ).fetchone()
        assert job is not None
        admin.execute(
            "UPDATE intake.file SET state = 'loading', job_id = %s WHERE id = %s", (job[0], upload.file_id)
        )
    enqueue_platform(database, "file_sweep")
    assert asyncio.run(work_once(database, registry("file_sweep"), "platform"))
    assert asyncio.run(work_once(database, registry("file_settle")))
    enqueue(database, workspace, "file_settle", {"file_id": str(upload.file_id), "job_id": job[0]}, "again")
    assert asyncio.run(work_once(database, registry("file_settle")))
    with database.admin() as admin:
        state = admin.execute(
            "SELECT state, failure_code, failure_trace IS NOT NULL FROM intake.file WHERE id = %s",
            (upload.file_id,),
        ).fetchone()
        assert state == ("failed", "attempts_exhausted", True)
        assert load_rows(admin, upload.file_id)[0][1:3] == ("failed", "attempts_exhausted")
        assert jobs_with_key(admin, f"notify:parse_failed:{load}") == 1
        actions = admin.execute(
            "SELECT action FROM audit.event WHERE workspace_id = %s AND action LIKE 'file.%%'", (workspace,)
        ).fetchall()
    assert actions == [("file.failed",)]


def test_the_sweep_is_a_platform_kind_with_both_steps() -> None:
    kinds = {kind.name: kind for kind in sweeps.KINDS}
    assert kinds["file_sweep"].scope == "platform"
    assert set(kinds["file_sweep"].steps) == {"late_files", "stalled_files"}
    assert kinds["file_settle"].scope == kinds["expected_report_check"].scope == "workspace"


# The late-report check, the stalled-file settle and the minute sweep, run through the worker.
