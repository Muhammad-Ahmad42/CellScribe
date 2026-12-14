import asyncio
from pathlib import Path
from uuid import UUID

import pytest

from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.intake import repository
from cellscribe.tests.integration.harness import SUPERUSER, Database, sessions
from cellscribe.tests.integration.intake_tools import add_upload
from cellscribe.tests.integration.job_tools import new_workspace

pytestmark = pytest.mark.integration


async def probe(database: Database, current: UUID, file_id: UUID) -> tuple[object, object]:
    async with (
        sessions(database, SUPERUSER) as pool,
        open_transaction(pool, workspace_id=current, user_id=None) as session,
    ):
        found = await repository.file_by_id(session, file_id)
        names = await repository.file_names(session, [file_id])
        await repository.mark_checking(session, file_id)
        return found, names


def test_file_statements_filter_by_workspace_without_row_level_security(
    database: Database, tmp_path: Path
) -> None:
    owner, other = new_workspace(database), new_workspace(database)
    with database.admin() as admin:
        upload = add_upload(admin, tmp_path, owner, b"cell,kpi\n1\n")
    found, names = asyncio.run(probe(database, other, upload.file_id))
    assert found is None
    assert names == {}
    with database.admin() as admin:
        row = admin.execute("SELECT state FROM intake.file WHERE id = %s", (upload.file_id,)).fetchone()
    assert row == ("received",)


# Security 5.1: intake file statements need their own workspace filter when row-level security is bypassed.
