import json
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.analysis.catalogue.start_rows import CAUSES, SIGNATURES

INSERT_CAUSE = text(
    "INSERT INTO analysis.cause_type (id, workspace_id, code, family, name, position) "
    "VALUES (:id, core.current_workspace(), :code, :family, :name, :position) "
    "ON CONFLICT (workspace_id, code) DO NOTHING"
)
INSERT_SIGNATURE = text(
    "INSERT INTO analysis.fault_signature (id, workspace_id, family, code, name, rule) "
    "VALUES (:id, core.current_workspace(), :family, :code, :name, CAST(:rule AS jsonb)) "
    "ON CONFLICT (workspace_id, code) DO NOTHING"
)
SIGNATURES_ACTIVE = text(
    "SELECT id, family, code, name, rule FROM analysis.fault_signature "
    "WHERE workspace_id = core.current_workspace() AND retired_at IS NULL ORDER BY code"
)
CAUSES_ACTIVE = text(
    "SELECT code, family FROM analysis.cause_type WHERE workspace_id = core.current_workspace() "
    "AND retired_at IS NULL ORDER BY family, position, code"
)
VERSIONS = text(
    "SELECT 's:' || code || ':' || version AS part FROM analysis.fault_signature "
    "WHERE workspace_id = core.current_workspace() AND retired_at IS NULL "
    "UNION ALL SELECT 'c:' || code || ':' || version FROM analysis.cause_type "
    "WHERE workspace_id = core.current_workspace() AND retired_at IS NULL ORDER BY 1"
)


async def add_starting_rows(session: AsyncSession) -> None:
    for cause in CAUSES:
        values = {"id": uuid7(), "code": cause.code, "family": cause.family, "name": cause.name}
        await session.execute(INSERT_CAUSE, {**values, "position": cause.position})
    for signature in SIGNATURES:
        values = {"id": uuid7(), "code": signature.code, "family": signature.family, "name": signature.name}
        await session.execute(INSERT_SIGNATURE, {**values, "rule": json.dumps(signature.rule)})


async def active_signatures(session: AsyncSession) -> list[tuple[UUID, str, str, str, object]]:
    rows = (await session.execute(SIGNATURES_ACTIVE)).all()
    return [(row.id, row.family, row.code, row.name, row.rule) for row in rows]


async def active_causes(session: AsyncSession) -> list[tuple[str, str]]:
    return [(row.code, row.family) for row in (await session.execute(CAUSES_ACTIVE)).all()]


async def version_parts(session: AsyncSession) -> list[str]:
    return [str(row.part) for row in (await session.execute(VERSIONS)).all()]


# The catalogue's rows: add the starting ones once, and read the active signatures and cause types.
