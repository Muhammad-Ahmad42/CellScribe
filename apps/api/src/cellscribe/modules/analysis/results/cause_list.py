from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.db.values import FAULT_FAMILIES
from cellscribe.modules.analysis.results import cursors, texts
from cellscribe.modules.analysis.results.list_schemas import CauseFamily, CauseFamilyPage, CauseItem

CAUSES = text(
    "SELECT code, family, name FROM analysis.cause_type WHERE workspace_id = core.current_workspace() "
    "AND retired_at IS NULL ORDER BY position, name, code"
)


async def _read(session: AsyncSession) -> list[CauseFamily]:
    rows = (await session.execute(CAUSES)).all()
    found: list[CauseFamily] = []
    for family in FAULT_FAMILIES:
        items = [CauseItem(code=r.code, name=r.name) for r in rows if r.family == family]
        if items:
            found.append(CauseFamily(code=family, name=texts.family_name(family), causes=items))
    return found


async def list_causes(context: WorkspaceContext, cursor: str | None, limit: int) -> CauseFamilyPage:
    found = cursors.decode(cursor, {"family"})
    async with context.transaction() as session:
        families = await _read(session)
    start = 0
    if found is not None:
        codes = [each.code for each in families]
        if cursors.text_of(found, "family") not in codes:
            raise cursors.refused()
        start = codes.index(cursors.text_of(found, "family")) + 1
    page = families[start : start + limit]
    more = cursors.encode({"family": page[-1].code}) if page and start + limit < len(families) else None
    return CauseFamilyPage(data=page, next_cursor=more)


# The listCauses read: the eight families in order, each with the workspace's causes; empty families left out.
