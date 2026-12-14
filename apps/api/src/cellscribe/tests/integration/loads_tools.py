import asyncio
from collections.abc import Awaitable, Callable
from pathlib import Path
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.tenancy import open_transaction
from cellscribe.tests.integration.harness import Admin, Database, sessions
from cellscribe.tests.integration.intake_tools import Placed, Upload, add_upload


def within[T](database: Database, workspace: UUID, work: Callable[[AsyncSession], Awaitable[T]]) -> T:
    async def run() -> T:
        async with (
            sessions(database) as pool,
            open_transaction(pool, workspace_id=workspace, user_id=None) as s,
        ):
            return await work(s)

    return asyncio.run(run())


def new_file(admin: Admin, root: Path, workspace: UUID, label: str, age: str = "0 seconds") -> Upload:
    return add_upload(admin, root, workspace, f"date,cell\n{label}\n".encode(), Placed(age=age))


def set_state(admin: Admin, file_id: UUID, state: str) -> None:
    admin.execute("UPDATE intake.file SET state = %s WHERE id = %s", (state, file_id))


def load_rows(admin: Admin, file_id: UUID) -> list[tuple[object, ...]]:
    rows = admin.execute(
        "SELECT id, state, failure_code, first_day, rows_rejected FROM intake.load WHERE file_id = %s "
        "ORDER BY started_at, id",
        (file_id,),
    ).fetchall()
    return [tuple(row) for row in rows]


def jobs_with_key(admin: Admin, key: str) -> int:
    row = admin.execute("SELECT count(*) FROM core.job WHERE dedupe_key LIKE %s", (f"%:{key}",)).fetchone()
    return int(str(row[0])) if row else 0


# Helpers for the intake load tests: a workspace transaction, new files, load rows and job keys.
