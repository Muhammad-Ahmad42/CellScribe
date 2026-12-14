import base64
import binascii
import json
from uuid import UUID

from cellscribe.core.access.checks import role_list_text
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.manager.open_issues import OpenIssue, open_issues
from cellscribe.modules.manager.schemas import CellRef, KpiRef, PersonRef, WithheldAction
from cellscribe.modules.manager.schemas_workload import IssueTriage, QueueIssue, WorkloadQueuePage
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.workflow import service as workflow

UNASSIGNED = "unassigned"
MAX_CURSOR = 64


def decode_offset(cursor: str | None) -> int:
    if cursor is None:
        return 0
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
    except (binascii.Error, ValueError):
        found = None
    if (
        len(cursor) > MAX_CURSOR
        or not isinstance(found, list)
        or len(found) != 1
        or type(found[0]) is not int
    ):
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])
    return max(0, found[0])


def encode_offset(offset: int) -> str:
    return base64.urlsafe_b64encode(json.dumps([offset]).encode()).decode().rstrip("=")


def triage_of(each: OpenIssue, assignee: PersonRef | None, context: WorkspaceContext) -> IssueTriage:
    can = Capability.ISSUES_TRIAGE in context.capabilities
    roles = list(required_roles_text(Capability.ISSUES_TRIAGE))
    reason = f"Needs the {role_list_text(tuple(roles))} role."
    offered = ("assign", "unwatch" if each.state == "watching" else "watch")
    held = (
        []
        if can
        else [
            WithheldAction(action=name, code="missing_capability", reason=reason, required_roles=roles)
            for name in offered
        ]
    )
    return IssueTriage.model_validate(
        {
            "issue_id": each.issue.id,
            "state": each.state,
            "assignee": assignee,
            "dismiss_reason": None,
            "version": each.version,
            "allowed_actions": list(offered) if can else [],
            "withheld_actions": held,
        }
    )


def parse_person(person: str) -> UUID | None:
    return None if person == UNASSIGNED else UUID(person)


async def list_queue(
    context: WorkspaceContext, person: str, limit: int, cursor: str | None
) -> WorkloadQueuePage:
    owner, start = parse_person(person), decode_offset(cursor)
    async with context.transaction() as session:
        names = await workflow.member_names(session)
        if owner is not None and owner not in names:
            raise ProblemError(NOT_FOUND)
        mine = sorted(
            (each for each in await open_issues(session) if each.owner_id == owner),
            key=lambda each: (each.fact.waiting_since, each.issue.id),
        )
        shown = mine[start : start + limit]
        cells = await normalisation.cell_names(session, sorted({each.issue.cell_id for each in shown}))
        kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session, with_retired=True)}
    ref = None if owner is None else PersonRef(id=owner, name=names[owner])
    data = [queue_issue(each, cells, kpis, ref, context) for each in shown if each.issue.cell_id in cells]
    more = start + limit < len(mine)
    return WorkloadQueuePage(
        data=data, next_cursor=encode_offset(start + limit) if more else None, total=len(mine), person=ref
    )


def queue_issue(
    each: OpenIssue,
    cells: dict[int, normalisation.CellName],
    kpis: dict[int, normalisation.KpiSetting],
    assignee: PersonRef | None,
    context: WorkspaceContext,
) -> QueueIssue:
    kpi = kpis[each.issue.slot]
    return QueueIssue.model_validate(
        {
            "issue_id": each.issue.id,
            "cell": CellRef(id=each.issue.cell_id, name=cells[each.issue.cell_id].name),
            "kpi": KpiRef(code=kpi.code, name=kpi.name, unit=kpi.unit, better=kpi.better),
            "severity": each.issue.severity,
            "waiting_since": each.fact.waiting_since,
            "triage": triage_of(each, assignee, context),
        }
    )


# H2's queue panel: one person's open issues, longest waiting first, with their triage for reassigning.
