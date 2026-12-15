from datetime import UTC, datetime
from typing import Literal

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.analysis.runs import actions, cursors
from cellscribe.modules.analysis.runs import gather as read
from cellscribe.modules.analysis.runs.item_view import days_of, list_item
from cellscribe.modules.analysis.runs.marks import gather_marks
from cellscribe.modules.analysis.runs.repository import ListFilter, list_runs
from cellscribe.modules.analysis.runs.run_schemas import RunPage
from cellscribe.modules.analysis.runs.schemas import WithheldAction
from cellscribe.modules.analysis.schemas import Trigger

TRIGGERS: tuple[Trigger, ...] = ("manual", "email", "schedule")
SEGMENTS = {"running": ("running", "queued", "stopping"), "done": ("done",), "failed": ("failed",)}


def parse_triggers(raw: str | None) -> tuple[str, ...] | None:
    if raw is None:
        return None
    wanted = tuple(dict.fromkeys(each.strip() for each in raw.split(",")))
    if not wanted or any(each not in TRIGGERS for each in wanted):
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/trigger", detail="is not one of the allowed values")]
        )
    return wanted


def page_actions(context: WorkspaceContext) -> tuple[list[Literal["start"]], list[WithheldAction]]:
    if Capability.ANALYSES_RUN in context.capabilities:
        return ["start"], []
    return [], actions.withheld(["start"])


async def run_page(
    session: AsyncSession,
    context: WorkspaceContext,
    found: ListFilter,
    cursor: str | None,
    limit: int,
) -> RunPage:
    rows = await list_runs(session, found, cursors.decode(cursor), limit + 1)
    shown = rows[:limit]
    gathered = await read.gather(session, shown)
    marks = await gather_marks(session, days_of(shown), datetime.now(UTC))
    last = shown[-1] if len(rows) > limit else None
    allowed, held = page_actions(context)
    return RunPage(
        data=[list_item(each, gathered, marks) for each in shown],
        next_cursor=None if last is None else cursors.encode(last.started_at, last.day, last.id),
        stale=marks.stale,
        allowed_actions=allowed,
        withheld_actions=held,
    )


# The page of listRuns: filtered runs newest first with the page's stale mark and its start action.
