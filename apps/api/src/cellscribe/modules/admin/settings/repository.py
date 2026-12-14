from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

READ = text(
    "SELECT w.id, w.name, coalesce(w.operator_name, '') AS operator_name, "
    "coalesce(w.region, '') AS region, w.version, w.settings, "
    "coalesce((SELECT z.time_zone FROM core.workspace_zone z WHERE z.workspace_id = w.id "
    "ORDER BY z.effective_on DESC LIMIT 1), w.time_zone) AS time_zone "
    "FROM core.workspace w WHERE w.id = core.current_workspace()"
)
UPDATE = text(
    "SELECT core.update_workspace_settings(:ws, :name, :operator, :region, :settings, :version)"
).bindparams(bindparam("settings", type_=JSONB()))
SET_ZONE = text("SELECT core.set_workspace_zone(:ws, :zone, :version)")


@dataclass(frozen=True)
class SettingsRow:
    id: UUID
    name: str
    operator_name: str
    region: str
    time_zone: str
    version: int
    settings: dict[str, object]


async def read_settings(session: AsyncSession) -> SettingsRow | None:
    row = (await session.execute(READ)).first()
    if row is None:
        return None
    return SettingsRow(
        row.id, row.name, row.operator_name, row.region, row.time_zone, row.version, dict(row.settings or {})
    )


async def update_details(
    session: AsyncSession, ws: UUID, values: dict[str, object], settings: dict[str, int], version: int
) -> int | None:
    found = await session.scalar(
        UPDATE,
        {
            "ws": ws,
            "name": values.get("name"),
            "operator": values.get("operator_name"),
            "region": values.get("region"),
            "settings": settings,
            "version": version,
        },
    )
    return None if found is None else int(found)


async def set_zone(session: AsyncSession, ws: UUID, zone: str, version: int) -> bool:
    return await session.scalar(SET_ZONE, {"ws": ws, "zone": zone, "version": version}) is not None


# J6's database calls: the settings row with the latest zone, and the two definers that write it.
