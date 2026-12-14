from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7

SETTING = text(
    "SELECT version FROM workflow.approver_setting WHERE workspace_id = core.current_workspace() FOR UPDATE"
)
SETTING_PLAIN = text(
    "SELECT version FROM workflow.approver_setting WHERE workspace_id = core.current_workspace()"
)
INSERT_SETTING = text(
    "INSERT INTO workflow.approver_setting (workspace_id, version, updated_by) "
    "VALUES (core.current_workspace(), :version, :by)"
)
BUMP = text(
    "UPDATE workflow.approver_setting SET version = :version, updated_by = :by, updated_at = now() "
    "WHERE workspace_id = core.current_workspace()"
)
USER_ROWS = text(
    "SELECT subject_type, user_id FROM workflow.approver_assignment WHERE user_id IS NOT NULL "
    "ORDER BY subject_type, position, user_id"
)
CLEAR = text(
    "DELETE FROM workflow.approver_assignment "
    "WHERE user_id IS NOT NULL AND subject_type = ANY (CAST(:types AS text[]))"
)
ADD = text(
    "INSERT INTO workflow.approver_assignment (id, workspace_id, subject_type, user_id, position) "
    "VALUES (:id, core.current_workspace(), :type, :user, :position)"
)
ROTA = text("SELECT user_id FROM workflow.complaint_rota ORDER BY position, user_id")
ROTA_DROP = text("DELETE FROM workflow.complaint_rota WHERE user_id <> ALL (CAST(:keep AS uuid[]))")
ROTA_UPSERT = text(
    "INSERT INTO workflow.complaint_rota (workspace_id, user_id, position) "
    "VALUES (core.current_workspace(), :user, :position) "
    "ON CONFLICT (workspace_id, user_id) DO UPDATE SET position = EXCLUDED.position"
)


async def version_of(session: AsyncSession, lock: bool = False) -> int:
    found = await session.scalar(SETTING if lock else SETTING_PLAIN)
    return 1 if found is None else int(found)


async def stored(session: AsyncSession) -> bool:
    return await session.scalar(SETTING_PLAIN) is not None


async def bump(session: AsyncSession, present: bool, version: int, by: UUID) -> None:
    await session.execute(BUMP if present else INSERT_SETTING, {"version": version, "by": by})


async def user_rows(session: AsyncSession) -> dict[str, list[UUID]]:
    found: dict[str, list[UUID]] = {}
    for each in (await session.execute(USER_ROWS)).all():
        found.setdefault(each.subject_type, []).append(each.user_id)
    return found


async def rota(session: AsyncSession) -> list[UUID]:
    return [each.user_id for each in (await session.execute(ROTA)).all()]


async def replace_assignments(session: AsyncSession, rows: dict[str, list[UUID]]) -> None:
    await session.execute(CLEAR, {"types": list(rows)})
    for subject_type, users in rows.items():
        for position, user in enumerate(users, start=1):
            values = {"id": uuid7(), "type": subject_type, "user": user, "position": position}
            await session.execute(ADD, values)


async def replace_rota(session: AsyncSession, users: list[UUID]) -> None:
    await session.execute(ROTA_DROP, {"keep": [str(each) for each in users]})
    for position, user in enumerate(users, start=1):
        await session.execute(ROTA_UPSERT, {"user": user, "position": position})


# The approvers' queries: the form's version, the named people per type, the rota and their replacement.
