import importlib
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.analysis.results.issue_schemas import CauseLabel


async def cause_labels(
    session: AsyncSession, context: WorkspaceContext, issue_id: UUID
) -> dict[str, CauseLabel]:
    ai = importlib.import_module("cellscribe.modules.ai.service")
    found = await ai.latest_cause_labels(session, issue_id)
    return {
        code: CauseLabel(
            cause_code=code,
            verdict=each.verdict,
            right_cause_code=each.right_cause_code,
            by_name=each.by_name or "Former member",
            by_you=each.by_user == context.user_id,
            at=each.at,
        )
        for code, each in found.items()
    }


async def note_id_of(session: AsyncSession, issue_id: UUID) -> UUID | None:
    ai = importlib.import_module("cellscribe.modules.ai.service")
    found = await ai.note_parts(session, [issue_id])
    return found[issue_id].note_id if issue_id in found else None


# The latest label on each of an issue's causes, and an issue's note, read from ai's published surface.
