from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.text.escaping import escape_body, escape_line
from cellscribe.modules.agent import complaint_reads as reads
from cellscribe.modules.agent import reply_repository as replies
from cellscribe.modules.agent.reads import reply_view
from cellscribe.modules.agent.schemas_complaints import Complaint
from cellscribe.modules.intake import service as intake
from cellscribe.modules.workflow import service as workflow
from cellscribe.modules.workflow.service import Approval

TEXT_LIMIT = 20000
NO_OUTAGE = "No outage check was run on the KPI files"


def approval_of(
    found: workflow.Approval | None, requested_by: dict[str, object] | None
) -> dict[str, object] | None:
    if found is None:
        return None
    return {
        "id": str(found.id),
        "status": found.status,
        "requested_at": found.requested_at,
        "requested_by": requested_by,
        "decided_by": None if found.decided_by is None else found.decided_by.model_dump(mode="json"),
        "decided_at": found.decided_at,
        "decision": found.decision,
        "reason_label": found.reason_label,
        "allowed_actions": list(found.allowed_actions),
    }


def _pct(classification: dict[str, object] | None) -> int:
    raw = (classification or {}).get("confidence_pct")
    return raw if isinstance(raw, int) else 0


async def compose(session: AsyncSession, context: WorkspaceContext, run_id: UUID) -> Complaint:
    row = await reads.find(session, context, run_id)
    names = await intake.member_names(session)
    item = await reads.item_of(session, context, row, names)
    message = await intake.read_message(session, row.message_id)
    sender = str(item["forwarded_by"]["address"])  # type: ignore[index]
    draft = await reads.draft_of(session, row, sender)
    reply = None if row.reply_id is None else await replies.get_reply(session, row.reply_id)
    found = await _approval(session, context, row.reply_id)
    asked_by = item["assignee"] if isinstance(item["assignee"], dict) else None
    steps = [] if reply is None or draft is None else await _steps(session, reply)
    day = row.received_at.date()
    pct = _pct(row.classification)
    subject = escape_line(row.subject or "", 200)
    body = "" if message is None else escape_body(message.body, TEXT_LIMIT)
    return Complaint.model_validate(
        {
            **item,
            "message": {
                "subject": subject or "Complaint",
                "text": body,
                "attachment_count": row.attachment_count,
                "gate_checks": [],
            },
            "type_confidence_pct": pct,
            "place": {"text": subject or "Complaint", "method": "none"},
            "window": {"from_day": day, "to_day": day, "time_of_day": None},
            "coverage": {"days_checked": [], "days_missing": []},
            "cells": [],
            "outage_check": {"source": "kpi_files", "result_label": NO_OUTAGE},
            "findings": {"summary": None, "not_enough_data": None},
            "draft": draft,
            "approval": approval_of(found, asked_by),
            "steps": steps,
            "sent_at": None if reply is None else reply.sent_at,
            "partial": None,
            "stale": None,
        }
    )


async def _approval(
    session: AsyncSession, context: WorkspaceContext, reply_id: UUID | None
) -> Approval | None:
    if reply_id is None:
        return None
    return await workflow.approval_of_subject(session, context, "complaint_reply", reply_id)


async def _steps(session: AsyncSession, reply: replies.ReplyRow) -> list[dict[str, object]]:
    draft = await replies.latest_draft(session, reply.id)
    return [] if draft is None else reply_view.steps_of(reply, draft)


# One complaint as F8 reads it: the masked message, draft, approval and timeline from the run's rows.
