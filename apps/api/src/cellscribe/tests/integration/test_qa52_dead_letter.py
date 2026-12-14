import asyncio
import json
from pathlib import Path
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import enqueue_platform, new_workspace, work_once
from cellscribe.tests.integration.loads_tools import new_file
from cellscribe.tests.integration.qa52_trace import traced
from cellscribe.tests.integration.test_intake_sweeps import registry

pytestmark = pytest.mark.integration


def stuck_load(admin: Admin, root: Path, workspace: UUID, label: str) -> tuple[UUID, UUID, int]:
    upload = new_file(admin, root, workspace, label)
    load = uuid7()
    admin.execute(
        "INSERT INTO intake.load (id, workspace_id, file_id, source_id) "
        "SELECT %s, workspace_id, id, source_id FROM intake.file WHERE id = %s",
        (load, upload.file_id),
    )
    payload = json.dumps({"file_id": str(upload.file_id)})
    job = admin.execute(
        "INSERT INTO core.job (workspace_id, kind, payload, dedupe_key, attempts, max_attempts, locked_by, "
        "locked_at) VALUES (%s, 'load', %s, %s, 4, 4, 'gone', now() - interval '91 seconds') RETURNING id",
        (workspace, payload, f"{workspace}:load:{upload.file_id}"),
    ).fetchone()
    assert job is not None
    admin.execute(
        "UPDATE intake.file SET state = 'loading', job_id = %s WHERE id = %s", (job[0], upload.file_id)
    )
    return upload.file_id, load, int(str(job[0]))


def keyed_jobs(admin: Admin, workspace: UUID, kind: str) -> list[tuple[str, object]]:
    rows = admin.execute(
        "SELECT dedupe_key, payload FROM core.job WHERE workspace_id = %s AND kind = %s", (workspace, kind)
    ).fetchall()
    return [(str(each[0]).split(":", 1)[1], each[1]) for each in rows]


def test_qa52_e4_a_load_that_timed_out_settles_as_attempts_exhausted_with_one_parse_failed_notify(
    database: Database, tmp_path: Path
) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        file_id, load, _ = stuck_load(admin, tmp_path, workspace, "late")
        swept = admin.execute("SELECT core.sweep_jobs()").fetchone()
        assert swept == (1,)
    enqueue_platform(database, "file_sweep")
    with traced() as trace:
        assert asyncio.run(work_once(database, registry("file_sweep"), "platform"))
        assert asyncio.run(work_once(database, registry("file_settle")))
    with database.admin() as admin:
        state = admin.execute(
            "SELECT f.state, f.failure_code, l.state, l.failure_code FROM intake.file f "
            "JOIN intake.load l ON l.file_id = f.id WHERE f.id = %s",
            (file_id,),
        ).fetchone()
        assert state == ("failed", "attempts_exhausted", "failed", "attempts_exhausted")
        notes = keyed_jobs(admin, workspace, "notify")
        assert notes == [(f"notify:parse_failed:{load}", {"load_id": str(load), "event": "parse_failed"})]
        assert keyed_jobs(admin, workspace, "analyse") == [(f"analyse:{load}", {"load_id": str(load)})]
        failed = admin.execute(
            "SELECT count(*) FROM core.event_outbox WHERE workspace_id = %s AND type = 'load.failed' "
            "AND resource_type = 'load' AND resource_id = %s",
            (workspace, str(load)),
        ).fetchone()
        assert failed == (1,)
        actor = admin.execute(
            "SELECT actor FROM audit.event WHERE workspace_id = %s AND action = 'file.failed'", (workspace,)
        ).fetchall()
        assert actor == [("system",)]
    assert trace.audits() == 1
    assert trace.late() == []


# QA for the dead-letter path: a timed-out load settles once and hands on analyse and notify, as system.
