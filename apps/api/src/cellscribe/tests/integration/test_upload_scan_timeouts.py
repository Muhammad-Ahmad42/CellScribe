import asyncio
from collections.abc import AsyncIterable
from pathlib import Path

import pytest

from cellscribe.integrations.scanner.verdicts import ScanResult, not_checked
from cellscribe.modules.intake import jobs as intake_jobs
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.intake_tools import (
    Placed,
    add_upload,
    enqueue_ingest,
    file_row,
    ingest_once,
)
from cellscribe.tests.integration.job_tools import kind_name, new_workspace

pytestmark = pytest.mark.integration

CSV = b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n"
EARLIER = (
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (%s, 'system', 'file.scan_timed_out', %s, '{}'::jsonb)"
)


class Slow:
    async def scan(self, chunks: AsyncIterable[bytes]) -> ScanResult:
        return not_checked("timed_out")


def run(database: Database, tmp_path: Path, earlier: int) -> tuple[object, ...]:
    kind = kind_name()
    workspace = new_workspace(database)
    with database.admin() as admin:
        upload = add_upload(admin, tmp_path, workspace, CSV, Placed(age="0 seconds"))
        for _ in range(earlier):
            admin.execute(EARLIER, (workspace, f"intake.file:{upload.file_id}"))
    enqueue_ingest(database, upload, kind)
    assert asyncio.run(ingest_once(database, tmp_path, 1, kind))
    with database.admin() as admin:
        return file_row(admin, upload.file_id)


def test_a_first_scan_time_out_waits_for_another_try(
    database: Database, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(intake_jobs, "scanner_of", lambda _context: Slow())
    assert run(database, tmp_path, 0)[:3] == ("checking", None, False)


def test_a_third_scan_time_out_fails_the_file(
    database: Database, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(intake_jobs, "scanner_of", lambda _context: Slow())
    assert run(database, tmp_path, 2)[:3] == ("failed", "attempts_exhausted", True)


# Scan time-outs: the first waits for another try, the third fails the file as attempts_exhausted.
