from pathlib import Path
from uuid import UUID, uuid4

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.intake import service as intake
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.loads_tools import load_rows, new_file, set_state, within

pytestmark = pytest.mark.integration


def test_begin_load_is_idempotent_and_sets_the_file_loading(database: Database, tmp_path: Path) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        upload = new_file(admin, tmp_path, workspace, "a")
    first = within(database, workspace, lambda s: intake.begin_load(s, upload.file_id, None))
    again = within(database, workspace, lambda s: intake.begin_load(s, upload.file_id, None))
    assert first is not None
    assert again is not None
    assert first.load_id == again.load_id
    assert (first.file_id, first.replaces_load_id) == (upload.file_id, None)
    assert first.file_name.startswith("KPI_")
    assert first.object_key == upload.key.value
    with database.admin() as admin:
        assert [row[1] for row in load_rows(admin, upload.file_id)] == ["checking"]
        state = admin.execute("SELECT state FROM intake.file WHERE id = %s", (upload.file_id,)).fetchone()
    assert state == ("loading",)


def test_begin_load_refuses_a_settled_file_and_a_load_that_is_not_open(
    database: Database, tmp_path: Path
) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        done, failed = new_file(admin, tmp_path, workspace, "b"), new_file(admin, tmp_path, workspace, "c")
        set_state(admin, done.file_id, "loaded")
        set_state(admin, failed.file_id, "failed")
    assert within(database, workspace, lambda s: intake.begin_load(s, done.file_id, None)) is None
    assert within(database, workspace, lambda s: intake.begin_load(s, failed.file_id, None)) is None
    assert within(database, workspace, lambda s: intake.begin_load(s, failed.file_id, uuid4())) is None


def test_a_reload_uses_the_load_written_first_and_clears_the_old_failure(
    database: Database, tmp_path: Path
) -> None:
    workspace, load = new_workspace(database), uuid7()
    with database.admin() as admin:
        upload = new_file(admin, tmp_path, workspace, "d")
        admin.execute(
            "UPDATE intake.file SET state = 'failed', failure_code = 'rows_rejected' WHERE id = %s",
            (upload.file_id,),
        )
        admin.execute(
            "INSERT INTO intake.load (id, workspace_id, file_id, source_id) "
            "SELECT %s, workspace_id, id, source_id FROM intake.file WHERE id = %s",
            (load, upload.file_id),
        )
    start = within(database, workspace, lambda s: intake.begin_load(s, upload.file_id, load))
    assert start is not None
    assert start.load_id == load
    with database.admin() as admin:
        row = admin.execute(
            "SELECT state, failure_code FROM intake.file WHERE id = %s", (upload.file_id,)
        ).fetchone()
    assert row == ("loading", None)


def test_must_wait_follows_pause_and_the_older_unsettled_file(database: Database, tmp_path: Path) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        older = new_file(admin, tmp_path, workspace, "e", "2 hours")
        newer = new_file(admin, tmp_path, workspace, "f", "1 hour")

    def waits(file_id: UUID) -> bool:
        return within(database, workspace, lambda s: intake.must_wait(s, file_id))

    assert (waits(older.file_id), waits(newer.file_id)) == (False, True)
    with database.admin() as admin:
        set_state(admin, older.file_id, "failed")
    assert waits(newer.file_id) is False
    with database.admin() as admin:
        admin.execute("UPDATE intake.source SET paused_at = now() WHERE workspace_id = %s", (workspace,))
    assert waits(newer.file_id) is True


async def reject(session: AsyncSession, file_id: UUID) -> intake.Settled | None:
    return await intake.settle_file(
        session, file_id, intake.FileOutcome("failed", code="rows_rejected", rows_rejected=3)
    )


def test_a_file_settles_once_with_its_load_events_and_a_last_audit_event(
    database: Database, tmp_path: Path
) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        upload = new_file(admin, tmp_path, workspace, "g")

    async def settle(s: AsyncSession) -> list[intake.Settled | None]:
        await intake.begin_load(s, upload.file_id, None)
        found = [await reject(s, upload.file_id), await reject(s, upload.file_id)]
        await intake.audit_file_settled(s, upload.file_id, "failed")
        return found

    first, second = within(database, workspace, settle)
    assert first is not None
    assert second is None
    with database.admin() as admin:
        assert load_rows(admin, upload.file_id)[0][1:] == ("failed", "rows_rejected", None, 3)
        events = admin.execute(
            "SELECT type, resource_type FROM core.event_outbox WHERE workspace_id = %s ORDER BY id",
            (workspace,),
        ).fetchall()
        actions = admin.execute(
            "SELECT action FROM audit.event WHERE workspace_id = %s ORDER BY seq", (workspace,)
        ).fetchall()
    assert ("load.failed", "load") in [tuple(event) for event in events]
    assert actions[-1] == ("file.failed",)


# The load hand-over: begin_load, the order rule and settle_file against a real database.
