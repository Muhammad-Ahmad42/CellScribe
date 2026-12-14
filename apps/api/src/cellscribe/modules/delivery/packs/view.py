from collections.abc import Mapping
from typing import Any

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.delivery.packs.schemas import (
    CompliancePack,
    CoverNote,
    PackKpi,
    PackRecipient,
    PackRow,
    PackState,
    ReportApproval,
)
from cellscribe.modules.delivery.reports.schemas import Period
from cellscribe.modules.delivery.shared import PersonRef, WithheldAction, withheld_for
from cellscribe.modules.workflow import service as workflow

EDITABLE = frozenset({"draft", "rejected", "expired"})
FIGURE_HELD = "A figure doesn't match its source rows."
WAITING_NOTE = "The pack is waiting for approval. Editing needs a new approval."


def state_of(status: str, approval: workflow.Approval | None) -> PackState:
    fixed: dict[str, PackState] = {
        "generating": "generating",
        "failed": "failed",
        "sent": "sent",
        "waiting_for_approval": "waiting",
    }
    if status in fixed:
        return fixed[status]
    if approval is None:
        return "draft"
    if approval.status == "expired":
        return "expired"
    if approval.decision == "rejected":
        return "rejected"
    return "waiting" if approval.status == "pending" or approval.decision else "draft"


def approval_view(approval: workflow.Approval | None) -> ReportApproval | None:
    if approval is None:
        return None
    return ReportApproval(
        id=approval.id,
        status=approval.status,
        decision=approval.decision,
        requested_at=approval.requested_at,
        waiting_for_you=approval.status == "pending" and "approve" in approval.allowed_actions,
        decided_by=None if approval.decided_by is None else PersonRef(**approval.decided_by.model_dump()),
        decided_at=approval.decided_at,
        reason_label=approval.reason_label,
        allowed_actions=list(approval.allowed_actions),
    )


def pack_of(row: Mapping[str, Any]) -> Mapping[str, Any]:
    return dict((row["structure"] or {}).get("pack", {}))


def to_row(row: Mapping[str, Any], state: PackState) -> PackRow:
    period = Period.model_validate({"from": row["period_start"], "to": row["period_end"]})
    return PackRow(id=row["id"], label=row["title"], period=period, state=state, built_at=row["built_at"])


def cover_view(cover: Mapping[str, Any] | None, state: str, context: WorkspaceContext) -> CoverNote | None:
    if not cover:
        return None
    allowed: list[Any] = []
    withheld: list[WithheldAction] = []
    can = Capability.COMPLIANCE_PACKS_EDIT in context.capabilities
    if state in EDITABLE:
        allowed, withheld = (
            (["edit"], []) if can else ([], [withheld_for("edit", Capability.COMPLIANCE_PACKS_EDIT)])
        )
    elif state == "waiting" and can:
        withheld = [
            WithheldAction(action="edit", code="waiting_for_approval", reason=WAITING_NOTE, required_roles=[])
        ]
    return CoverNote(
        id=cover["id"],
        body=[{"text": cover["text"]}] if cover.get("text") else [],
        written_by=cover["written_by"],
        written_at=cover["written_at"],
        number_check=cover["check"],
        data_used=cover["data_used"],
        not_checked=cover["not_checked"],
        version=cover["version"],
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


def pack_actions(
    state: str, context: WorkspaceContext, approval: workflow.Approval | None, held: bool
) -> tuple[list[Any], list[WithheldAction]]:
    allowed: list[Any] = []
    withheld: list[WithheldAction] = []
    if state in EDITABLE:
        if Capability.COMPLIANCE_PACKS_EDIT not in context.capabilities:
            withheld.append(withheld_for("submit", Capability.COMPLIANCE_PACKS_EDIT))
        elif held:
            withheld.append(
                WithheldAction(action="submit", code="figure_held", reason=FIGURE_HELD, required_roles=[])
            )
        else:
            allowed.append("submit")
    if state == "waiting" and approval is not None and approval.status == "pending":
        allowed += list(approval.allowed_actions)
        withheld += [WithheldAction.model_validate(each.model_dump()) for each in approval.withheld_actions]
    return allowed, withheld


def to_pack(
    row: Mapping[str, Any], context: WorkspaceContext, approval: workflow.Approval | None
) -> CompliancePack:
    state = state_of(str(row["status"]), approval)
    pack = pack_of(row)
    cover = pack.get("cover_note")
    held = bool(cover and cover["check"]["mismatches"])
    allowed, withheld = pack_actions(state, context, approval, held)
    period = Period.model_validate({"from": row["period_start"], "to": row["period_end"]})
    return CompliancePack(
        id=row["id"],
        label=row["title"],
        period=period,
        built_at=row["built_at"],
        sent_at=row["sent_at"],
        table_count=pack.get("table_count", 0),
        state=state,
        recipients=[
            PackRecipient(kind=each["kind"], label=each["label"], count=each.get("count"))
            for each in pack.get("recipients", [])
        ],
        approver_label=None if approval is None else approval.approver_label,
        approval=approval_view(approval),
        content_hash=f"sha256:{row['content_hash'] or '0' * 64}",
        kpis=[PackKpi.model_validate(each) for each in pack.get("kpis", [])],
        cover_note=cover_view(cover, state, context),
        partial=None,
        stale=None,
        trace_id=None,
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


# The contract's pack from a report row: its state from the report and approval, and what the caller may do.
