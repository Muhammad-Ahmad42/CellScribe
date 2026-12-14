from collections import defaultdict
from datetime import UTC, datetime, timedelta
from uuid import UUID

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.modules.manager.open_issues import open_issues
from cellscribe.modules.manager.parts import read_marks
from cellscribe.modules.manager.schemas import WithheldAction
from cellscribe.modules.manager.schemas_workload import TeamWorkload
from cellscribe.modules.manager.workload_rows import build_rows, median_minutes, totals_of
from cellscribe.modules.manager.workload_sort import sort_rows
from cellscribe.modules.workflow import service as workflow

WINDOW_DAYS = 14
REASSIGN_REASON = "Reassigning needs permission to triage issues."


def reassign_actions(context: WorkspaceContext) -> tuple[list[str], list[WithheldAction]]:
    if Capability.ISSUES_TRIAGE in context.capabilities:
        return ["reassign"], []
    roles = list(required_roles_text(Capability.ISSUES_TRIAGE))
    held = WithheldAction(
        action="reassign", code="missing_capability", reason=REASSIGN_REASON, required_roles=roles
    )
    return [], [held]


def turnaround_by_person(decided: list[workflow.Decided]) -> dict[UUID, int]:
    each_person: dict[UUID, list[int]] = defaultdict(list)
    for item in decided:
        each_person[item.decided_by].append(item.minutes)
    return {person: found for person, values in each_person.items() if (found := median_minutes(values))}


async def get_workload(context: WorkspaceContext, sort: str, trace_id: str) -> TeamWorkload:
    now = datetime.now(UTC)
    async with context.transaction() as session:
        issues = [each.fact for each in await open_issues(session)]
        pending = await workflow.pending_items(session, context)
        decided = await workflow.decided_since(session, now - timedelta(days=WINDOW_DAYS))
        names = await workflow.member_names(session)
    rows = build_rows(issues, pending, turnaround_by_person(decided), names)
    partial, stale = await read_marks(context, trace_id)
    allowed, withheld = reassign_actions(context)
    return TeamWorkload.model_validate(
        {
            "rows": sort_rows(rows, sort),
            "totals": totals_of(issues, pending, [each.minutes for each in decided]),
            "window_days": WINDOW_DAYS,
            "partial": partial,
            "stale": stale,
            "allowed_actions": allowed,
            "withheld_actions": withheld,
            "checked_at": now,
        }
    )


# H2's read: open issues, waiting notes and approvals counted per person, with the turnaround medians.
