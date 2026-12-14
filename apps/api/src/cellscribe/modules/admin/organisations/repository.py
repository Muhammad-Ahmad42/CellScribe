from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

ORGANISATION = text(
    "SELECT o.id, o.name, o.kind, o.country, o.version, "
    "(SELECT count(*) FROM core.workspace w WHERE w.organisation_id = o.id) "
    "FROM core.organisation o WHERE o.id = :org"
)
WORKSPACES = text(
    "SELECT w.id, w.name, coalesce(nullif(w.operator_name, ''), o.name), "
    "coalesce(nullif(w.region, ''), w.name), w.time_zone, core.is_member(w.id) "
    "FROM core.workspace w JOIN core.organisation o ON o.id = w.organisation_id "
    "WHERE w.organisation_id = :org AND (CAST(:ws AS uuid) IS NULL OR w.id = CAST(:ws AS uuid)) "
    "AND (CAST(:after_name AS text) IS NULL OR (lower(w.name), w.id) > (CAST(:after_name AS text), "
    "CAST(:after_id AS uuid))) ORDER BY lower(w.name), w.id LIMIT :limit"
)
COUNTS = text("SELECT workspace_id, members, admins FROM core.org_memberships_counts(:org)")
OWN_ROLES = text(
    "SELECT workspace_id, role FROM core.membership "
    "WHERE user_id = core.current_user_id() AND ended_at IS NULL"
)
UPDATE_ORGANISATION = text("SELECT core.update_organisation(:org, :name, :kind, :country, :version)")
CREATE_WORKSPACE = text(
    "SELECT core.create_workspace(:id, :org, :name, :operator, :region, :zone, :data_region)"
)
ASSIGN_ADMIN = text("SELECT core.assign_workspace_admin(:ws, :user)")


@dataclass(frozen=True)
class OrganisationRow:
    id: UUID
    name: str
    kind: str
    country: str | None
    version: int
    workspace_count: int


@dataclass(frozen=True)
class WorkspaceRow:
    id: UUID
    name: str
    operator_name: str
    region: str
    time_zone: str
    is_member: bool


async def one_organisation(session: AsyncSession, organisation_id: UUID) -> OrganisationRow | None:
    row = (await session.execute(ORGANISATION, {"org": organisation_id})).first()
    if row is None:
        return None
    return OrganisationRow(row[0], str(row[1]), str(row[2]), row[3], int(row[4]), int(row[5]))


async def workspaces(
    session: AsyncSession,
    organisation_id: UUID,
    after: tuple[str, UUID] | None,
    limit: int,
    only: UUID | None = None,
) -> list[WorkspaceRow]:
    values = {
        "org": organisation_id,
        "ws": only,
        "after_name": None if after is None else after[0],
        "after_id": None if after is None else after[1],
        "limit": limit,
    }
    rows = await session.execute(WORKSPACES, values)
    return [WorkspaceRow(r[0], str(r[1]), str(r[2]), str(r[3]), str(r[4]), bool(r[5])) for r in rows]


async def counts(session: AsyncSession, organisation_id: UUID) -> dict[UUID, tuple[int, int]]:
    rows = await session.execute(COUNTS, {"org": organisation_id})
    return {row[0]: (int(row[1]), int(row[2])) for row in rows}


async def own_roles(session: AsyncSession) -> dict[UUID, str]:
    return {row[0]: str(row[1]) for row in await session.execute(OWN_ROLES)}


async def update_organisation(
    session: AsyncSession,
    organisation_id: UUID,
    changes: dict[str, str | None],
    version: int,
) -> int | None:
    values = {"org": organisation_id, "version": version, **changes}
    found = await session.scalar(UPDATE_ORGANISATION, values)
    return None if found is None else int(found)


async def create_workspace(session: AsyncSession, values: dict[str, object]) -> None:
    await session.execute(CREATE_WORKSPACE, values)


async def assign_admin(session: AsyncSession, workspace_id: UUID, user_id: UUID) -> bool:
    return bool(await session.scalar(ASSIGN_ADMIN, {"ws": workspace_id, "user": user_id}))


# Reads and definer calls of the organisation routes: details, workspaces, counts, own roles, create, assign.
