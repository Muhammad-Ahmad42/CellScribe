from collections.abc import Mapping
from typing import Any
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.problems import (
    CONTENT_CHANGED,
    FORBIDDEN,
    NOT_FOUND,
    VALIDATION,
    FieldError,
    ProblemError,
)
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.packs import repository as packs
from cellscribe.modules.delivery.packs.problems import ALREADY_WAITING, NOT_READY
from cellscribe.modules.delivery.packs.schemas import PackApprovalRequest
from cellscribe.modules.delivery.packs.subject import SUBJECT
from cellscribe.modules.delivery.packs.view import approval_view
from cellscribe.modules.workflow import service as workflow

HELD = "A figure doesn't match its source rows."
CHANGED = "The pack changed since you opened it. Read it again."
NO_RECIPIENTS = FieldError(
    pointer="/recipients", detail="This pack has no list to send to.", code="list_not_usable"
)


def _checked(row: Mapping[str, Any] | None, body: PackApprovalRequest) -> Mapping[str, Any]:
    if row is None:
        raise ProblemError(NOT_FOUND)
    if body.content_hash != f"sha256:{row['content_hash']}":
        raise ProblemError(CONTENT_CHANGED, CHANGED)
    if row["status"] == "waiting_for_approval":
        raise ProblemError(ALREADY_WAITING, "This pack already waits for approval.")
    if row["status"] != "built":
        raise ProblemError(NOT_READY)
    pack = (row["structure"] or {}).get("pack", {})
    if pack.get("cover_note", {}).get("check", {}).get("mismatches"):
        raise ProblemError(FORBIDDEN, HELD)
    if not pack.get("recipients"):
        raise ProblemError(VALIDATION, errors=[NO_RECIPIENTS])
    return row


async def _ask(session: AsyncSession, context: WorkspaceContext, pack_id: UUID, digest: str) -> None:
    await packs.set_status(session, pack_id, "waiting_for_approval")
    approval_id, created = await workflow.request_approval(session, SUBJECT, pack_id, digest, context.user_id)
    if not created:
        return
    await append_event(session, OutboxEvent(EventType.APPROVAL_REQUESTED, "approval", str(approval_id)))
    await repository.audit(
        session,
        "compliance_pack.sent_for_approval",
        f"delivery.report:{pack_id}",
        {"approval": str(approval_id)},
    )
    await repository.enqueue(
        session, "notify", {"approval_id": str(approval_id)}, f"approval_requested:{approval_id}"
    )


async def submit(
    context: WorkspaceContext, asked: RequestKey, pack_id: UUID, body: PackApprovalRequest
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        _checked(await packs.lock(session, pack_id), body)
        await _ask(session, context, pack_id, body.content_hash)
        approval = await workflow.approval_of_subject(session, context, SUBJECT, pack_id)
        found = approval_view(approval)
        if found is None:
            raise LookupError("approval")
        return Answer(201, found)

    return await run_once(context, asked, work)


# submitCompliancePack: checked against the hash seen, held figures and list, then asked in one transaction.
