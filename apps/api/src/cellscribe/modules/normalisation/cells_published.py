from collections.abc import Mapping, Sequence
from typing import Literal
from uuid import UUID

from sqlalchemy import Row, text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.core.problems import CONTENT_CHANGED, VALIDATION, FieldError, ProblemError
from cellscribe.modules.normalisation import cells_sql as sql
from cellscribe.modules.normalisation.cells_sql import CellFilter, CellsPage, PublishedCell
from cellscribe.modules.normalisation.network_reads import GroupInfo

Kind = Literal["region", "cluster"]


async def _built(session: AsyncSession, rows: Sequence[Row[tuple[object, ...]]]) -> list[PublishedCell]:
    found: dict[tuple[int, str], GroupInfo] = {}
    ids = [int(each.id) for each in rows]
    for g in (await session.execute(sql.GROUPS, {"cells": ids})).all():
        found[(g.cell_id, g.kind)] = GroupInfo(g.id, g.name, g.kind)
    return [sql.published(each, found) for each in rows]


async def list_cells(session: AsyncSession, found: CellFilter, after: str | None, limit: int) -> CellsPage:
    values = {"q": found.q, "rat": found.rat, "region": found.region, "cluster": found.cluster}
    rows = (await session.execute(sql.PAGE, {**values, "after": after, "limit": limit})).all()
    counts = (await session.execute(sql.COUNTS, values)).one()
    cells = await _built(session, rows)
    return CellsPage(cells, int(counts.total), int(counts.sites), int(counts.without_site))


async def one_cell(session: AsyncSession, cell_id: int) -> PublishedCell | None:
    rows = (await session.execute(sql.ONE, {"id": cell_id})).all()
    return (await _built(session, rows))[0] if rows else None


def _invalid(pointer: str, detail: str) -> ProblemError:
    return ProblemError(VALIDATION, detail, [FieldError(pointer=pointer, detail=detail)])


async def _site_for(session: AsyncSession, old: PublishedCell, changes: Mapping[str, object]) -> UUID | None:
    code = changes.get("site_code")
    site_id = old.site.id if old.site else None
    if code is not None:
        site_id = (await session.execute(sql.UPSERT_SITE, {"id": uuid7(), "code": code})).scalar_one()
    if "latitude" in changes or "longitude" in changes:
        if site_id is None:
            raise _invalid("/site_code", "Enter a site code before setting a place.")
        place = {"id": site_id, "lat": changes.get("latitude"), "lon": changes.get("longitude")}
        await session.execute(sql.SET_PLACE, place)
    return site_id


async def _regroup(session: AsyncSession, cell_id: int, kind: Kind, group: UUID | None) -> None:
    if group is not None:
        found = (await session.execute(sql.GROUP_KIND, {"id": group})).scalar_one_or_none()
        if found != kind:
            raise _invalid(f"/{kind}_id", f"This is not a {kind} group of the workspace.")
    await session.execute(sql.DROP_MEMBER, {"cell": cell_id, "kind": kind})
    if group is not None:
        await session.execute(sql.ADD_MEMBER, {"group": group, "cell": cell_id})


async def _update(
    session: AsyncSession, cell_id: int, changes: Mapping[str, object], site: UUID | None
) -> None:
    columns = [name for name in sql.CELL_COLUMNS if name in changes]
    sets = ", ".join([f"{name} = :{name}" for name in columns] + ["site_id = :site", "version = version + 1"])
    where = "WHERE workspace_id = core.current_workspace() AND id = :id"
    values = {name: changes[name] for name in columns} | {"site": site, "id": cell_id}
    await session.execute(text(" ".join(("UPDATE net.cell SET", sets, where))), values)


async def correct_cell(
    session: AsyncSession, cell_id: int, changes: Mapping[str, object], expected: list[int] | None
) -> tuple[PublishedCell, PublishedCell] | None:
    old = await one_cell(session, cell_id)
    if old is None:
        return None
    if expected is not None and old.version not in expected:
        raise ProblemError(CONTENT_CHANGED, "This item changed since you opened it.")
    site = await _site_for(session, old, changes)
    for kind in ("region", "cluster"):
        if f"{kind}_id" in changes:
            group = changes[f"{kind}_id"]
            await _regroup(session, cell_id, kind, group if isinstance(group, UUID) else None)
    await _update(session, cell_id, changes, site)
    new = await one_cell(session, cell_id)
    if new is None:
        return None
    return old, new


# The cells J9 lists and corrects, published through service.py: a page by name, one row, a correction.
