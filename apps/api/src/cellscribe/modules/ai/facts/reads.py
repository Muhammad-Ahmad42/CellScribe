from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, ProblemError, ProblemType
from cellscribe.modules.ai.facts import rows, view
from cellscribe.modules.ai.facts.resolve import Resolved, resolve_fact
from cellscribe.modules.ai.facts.schemas import Fact, FactRowPage
from cellscribe.modules.normalisation import service as normalisation

REMOVED = ProblemType("/problems/fact-removed", "No longer kept", 410)
GONE = "This figure's facts were removed after the workspace's retention period."


async def _readable(session: AsyncSession, context: WorkspaceContext, fact_id: str) -> Resolved:
    found = await resolve_fact(session, fact_id)
    if found is None or found.capability not in context.capabilities:
        raise ProblemError(NOT_FOUND)
    if found.removed_at is not None:
        raise ProblemError(REMOVED, GONE)
    return found


async def get_fact(context: WorkspaceContext, fact_id: str) -> Fact:
    async with context.transaction() as session:
        return await view.build_fact(session, await _readable(session, context, fact_id))


async def list_fact_rows(
    context: WorkspaceContext, fact_id: str, cursor: str | None, limit: int
) -> FactRowPage:
    async with context.transaction() as session:
        found = await _readable(session, context, fact_id)
        kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session, with_retired=True)}
        return await rows.build_page(session, found, kpis[found.slot], cursor, limit)


# The two fact reads: one 404 for unknown, foreign or unreadable facts, 410 once removed.
