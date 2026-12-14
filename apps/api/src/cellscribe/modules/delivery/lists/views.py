from collections.abc import Mapping
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.delivery import catalogue_names
from cellscribe.modules.delivery import repository as delivery
from cellscribe.modules.delivery.lists import repository
from cellscribe.modules.delivery.lists.changes import SUBJECT
from cellscribe.modules.delivery.lists.schemas import (
    Change,
    ChangeApproval,
    LastChange,
    ListDetail,
    ListRow,
    ListUse,
    PendingChange,
    Rename,
)
from cellscribe.modules.delivery.notifications import audience
from cellscribe.modules.delivery.shared import (
    FORMER,
    PersonRef,
    WithheldAction,
    names,
    person,
    waiting_withheld,
    withheld_for,
)
from cellscribe.modules.workflow import service as workflow
from cellscribe.modules.workflow.schemas import PersonRef as WorkflowPerson

Known = Mapping[UUID, str]
DECIDERS = Capability.APPROVALS_DECIDE_RECIPIENT_LIST_CHANGE


def _ref(found: WorkflowPerson | None) -> PersonRef | None:
    return None if found is None else PersonRef(id=found.id, name=found.name)


def _who(known: Known, user: UUID) -> PersonRef:
    return person(known, user) or PersonRef(id=user, name=FORMER)


async def _approval_of(
    session: AsyncSession, context: WorkspaceContext, change_id: UUID
) -> workflow.Approval | None:
    return await workflow.approval_of_subject(session, context, SUBJECT, change_id)


def _actions(
    context: WorkspaceContext, change: Mapping[str, Any], approval: workflow.Approval | None
) -> list[Any]:
    if change["state"] != "pending":
        return []
    found: list[Any] = [] if approval is None else list(approval.allowed_actions)
    return [*found, "withdraw"] if change["proposed_by"] == context.user_id else found


async def _approval_view(
    session: AsyncSession, change: Mapping[str, Any], approval: workflow.Approval | None
) -> ChangeApproval:
    holders = await audience.holders(session, DECIDERS)
    count = len([each for each in holders if each["user_id"] != change["proposed_by"]])
    withdrawn = change["state"] == "withdrawn"
    return ChangeApproval(
        id=approval.id if approval else change["id"],
        status="expired" if withdrawn or approval is None else approval.status,
        decided_by=None if approval is None or withdrawn else _ref(approval.decided_by),
        decided_at=None if approval is None else approval.decided_at,
        reason_label=None if approval is None else approval.reason_label,
        approver_count=count,
    )


async def change_view(
    session: AsyncSession, context: WorkspaceContext, change: Mapping[str, Any], known: Known
) -> Change:
    approval = await _approval_of(session, context, change["id"])
    body = change["change"]
    rename = body.get("rename")
    shown = await _approval_view(session, change, approval)
    withheld = (
        []
        if approval is None
        else [WithheldAction(**each.model_dump()) for each in approval.withheld_actions]
    )
    return Change.model_validate(
        {
            "id": change["id"],
            "list_id": change["list_id"],
            "list_name": change["list_name"],
            "state": change["state"],
            "base_version": change["base_version"],
            "rename": None if rename is None else Rename(**{"from": rename["from"], "to": rename["to"]}),
            "adds": body["adds"],
            "removes": body["removes"],
            "proposed_by": _who(known, change["proposed_by"]),
            "requested_at": change["requested_at"],
            "closed_at": change["closed_at"],
            "content_hash": change["content_hash"],
            "approval": shown,
            "allowed_actions": _actions(context, change, approval),
            "withheld_actions": withheld,
        }
    )


async def uses(session: AsyncSession, list_id: UUID) -> list[ListUse]:
    found = [
        ListUse(kind="schedule", id=each["id"], label=each["name"])
        for each in await repository.used_schedules(session, list_id)
    ]
    for each in await repository.used_rules(session, list_id):
        label = await catalogue_names.rule_label(
            session, each["group_id"], each["slot"], each["operator"], each["threshold"]
        )
        found.append(ListUse(kind="alert_rule", id=each["id"], label=label))
    policy = await delivery.policy(session)
    if policy is not None and policy["recipient_list_id"] == list_id:
        found.append(ListUse(kind="daily_reply", id=None, label="Daily reply"))
    return found


async def last_change(
    session: AsyncSession, context: WorkspaceContext, list_id: UUID, known: Known
) -> LastChange | None:
    found = await repository.last_change(session, list_id)
    approval = None if found is None else await _approval_of(session, context, found["id"])
    if found is None or approval is None or approval.decided_by is None:
        return None
    return LastChange(
        applied_at=found["closed_at"],
        proposed_by=_who(known, found["proposed_by"]),
        approved_by=PersonRef(id=approval.decided_by.id, name=approval.decided_by.name),
    )


def edit_state(context: WorkspaceContext, waiting: bool) -> tuple[list[Any], list[WithheldAction]]:
    if Capability.RECIPIENT_LISTS_MANAGE not in context.capabilities:
        return [], [withheld_for("edit", Capability.RECIPIENT_LISTS_MANAGE)]
    return ([], [waiting_withheld("edit")]) if waiting else (["edit"], [])


async def base_of(
    session: AsyncSession, context: WorkspaceContext, row: Mapping[str, Any], known: Known, waiting: bool
) -> dict[str, Any]:
    allowed, withheld = edit_state(context, waiting)
    return {
        "id": row["id"],
        "name": row["name"],
        "audience": row["kind"],
        "status": row["status"],
        "member_count": row["member_count"],
        "used_by": await uses(session, row["id"]),
        "last_change": await last_change(session, context, row["id"], known),
        "version": row["version"],
        "allowed_actions": allowed,
        "withheld_actions": withheld,
    }


async def list_row(
    session: AsyncSession, context: WorkspaceContext, row: Mapping[str, Any], known: Known
) -> ListRow:
    pending = await repository.pending_change(session, row["id"])
    brief = None
    if pending is not None:
        full = await change_view(session, context, pending, known)
        brief = PendingChange(
            id=full.id,
            approval_id=full.approval.id,
            proposed_by=full.proposed_by,
            requested_at=full.requested_at,
            allowed_actions=full.allowed_actions,
        )
    return ListRow(**await base_of(session, context, row, known, pending is not None), pending_change=brief)


async def list_detail(session: AsyncSession, context: WorkspaceContext, list_id: UUID) -> ListDetail | None:
    row = await repository.get_list(session, list_id)
    if row is None:
        return None
    known = await names(session)
    pending = await repository.pending_change(session, list_id)
    change = None if pending is None else await change_view(session, context, pending, known)
    return ListDetail(**await base_of(session, context, row, known, pending is not None), change=change)


# Composing the contract's list and change views from rows, workflow's approval and the catalogue.
