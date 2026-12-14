import asyncio
from pathlib import Path
from uuid import UUID

import pytest

from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.modules.intake import jobs as intake_jobs
from cellscribe.tests.fake_clamd import built_test_virus, free_port, running_clamd
from cellscribe.tests.intake_files import MACRO_TYPES, workbook
from cellscribe.tests.integration.audit_tools import actions
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.intake_tools import (
    Placed,
    Upload,
    add_upload,
    enqueue_ingest,
    file_events,
    file_row,
    ingest_once,
    jobs_of,
)
from cellscribe.tests.integration.job_tools import kind_name, new_workspace

pytestmark = pytest.mark.integration

CSV = b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n"


@pytest.fixture
def kind() -> str:
    return kind_name()


def uploaded(database: Database, root: Path, data: bytes, kind: str, age: str = "0 seconds") -> Upload:
    workspace = new_workspace(database)
    with database.admin() as admin:
        upload = add_upload(admin, root, workspace, data, Placed(age=age))
    enqueue_ingest(database, upload, kind)
    return upload


async def scanned(database: Database, root: Path, kind: str) -> bool:
    async with running_clamd() as fake:
        return await ingest_once(database, root, fake.port, kind)


def file_actions(database: Database, workspace: UUID) -> list[str]:
    with database.admin() as admin:
        return [action for action in actions(admin, workspace) if action.startswith("file.")]


def test_a_clean_csv_is_handed_to_the_load_job(database: Database, tmp_path: Path, kind: str) -> None:
    upload = uploaded(database, tmp_path, CSV, kind)
    assert asyncio.run(scanned(database, tmp_path, kind))
    with database.admin() as admin:
        loads = jobs_of(admin, upload.workspace, "load")
        assert [row[1] for row in loads] == [{"file_id": str(upload.file_id)}]
        assert file_row(admin, upload.file_id) == ("checking", None, False, True, loads[0][0], "text/csv")
        assert jobs_of(admin, upload.workspace, kind)[0][4] is True
        assert file_events(admin, upload.workspace, upload.file_id) >= 3
    assert file_actions(database, upload.workspace) == ["file.checked"]


def test_an_infected_file_is_deleted_audited_and_never_loaded(
    database: Database, tmp_path: Path, kind: str
) -> None:
    upload = uploaded(database, tmp_path, CSV + built_test_virus(), kind)
    assert asyncio.run(scanned(database, tmp_path, kind))
    assert not LocalStorage(tmp_path).path_for(upload.key).exists()
    with database.admin() as admin:
        assert file_row(admin, upload.file_id)[:4] == ("infected", "malware_found", True, False)
        assert jobs_of(admin, upload.workspace, "load") == []
        detail = admin.execute(
            "SELECT detail ->> 'threat' FROM audit.event "
            "WHERE workspace_id = %s AND action = 'file.infected'",
            (upload.workspace,),
        ).fetchone()
    assert detail == ("Eicar-Test-Signature",)


def test_a_scanner_that_is_down_never_leads_to_a_parse(
    database: Database, tmp_path: Path, monkeypatch: pytest.MonkeyPatch, kind: str
) -> None:
    async def never(*_: object) -> str:
        raise AssertionError("the file was read before it was scanned")

    monkeypatch.setattr(intake_jobs, "inspect_upload", never)
    upload = uploaded(database, tmp_path, CSV, kind)
    assert asyncio.run(ingest_once(database, tmp_path, free_port(), kind))
    with database.admin() as admin:
        ingest = jobs_of(admin, upload.workspace, kind)[0]
        assert (ingest[2], ingest[3], ingest[4], ingest[5]) == ("waiting_for_scan", 0, False, True)
        assert file_row(admin, upload.file_id)[0] == "checking"
        assert jobs_of(admin, upload.workspace, "load") == []
    assert LocalStorage(tmp_path).path_for(upload.key).exists()


def test_a_file_waiting_for_the_scanner_over_a_day_fails(
    database: Database, tmp_path: Path, kind: str
) -> None:
    upload = uploaded(database, tmp_path, CSV, kind, age="25 hours")
    assert asyncio.run(ingest_once(database, tmp_path, free_port(), kind))
    with database.admin() as admin:
        assert file_row(admin, upload.file_id)[:3] == ("failed", "attempts_exhausted", True)
        assert jobs_of(admin, upload.workspace, "load") == []
    assert file_actions(database, upload.workspace) == ["file.failed"]


@pytest.mark.parametrize(
    "data",
    [b"%PDF-1.7\n", workbook({"xl/vbaProject.bin": b"macro"}), workbook(types=MACRO_TYPES)],
    ids=["pdf", "vba", "macro-type"],
)
def test_a_wrong_type_or_macro_workbook_fails_unread(
    database: Database, tmp_path: Path, data: bytes, kind: str
) -> None:
    upload = uploaded(database, tmp_path, data, kind)
    assert asyncio.run(scanned(database, tmp_path, kind))
    with database.admin() as admin:
        assert file_row(admin, upload.file_id)[:2] == ("failed", "type_not_allowed")
        assert jobs_of(admin, upload.workspace, "load") == []


def test_a_key_of_another_workspace_is_never_scanned(database: Database, tmp_path: Path, kind: str) -> None:
    workspace, other = new_workspace(database), new_workspace(database)
    with database.admin() as admin:
        upload = add_upload(admin, tmp_path, workspace, CSV, Placed(key_owner=other))
    enqueue_ingest(database, upload, kind)

    async def run() -> int:
        async with running_clamd() as fake:
            await ingest_once(database, tmp_path, fake.port, kind)
            return len(fake.received)

    assert asyncio.run(run()) == 0
    with database.admin() as admin:
        assert file_row(admin, upload.file_id)[0] == "received"
        error = admin.execute(
            "SELECT last_error FROM core.job WHERE workspace_id = %s AND kind = %s", (workspace, kind)
        ).fetchone()
    assert error is not None
    assert "BadPayloadError" in str(error[0])


# The ingest job: clean hand-over, an infected file deleted and audited, the scanner down, wrong types.
