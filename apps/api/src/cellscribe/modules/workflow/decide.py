from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.events.registry import EventType
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.problems import (
    CONTENT_CHANGED,
    FORBIDDEN,
    NOT_FOUND,
    VALIDATION,
    FieldError,
    ProblemError,
    ProblemExtras,
)
from cellscribe.modules.workflow import records, repository, subjects
from cellscribe.modules.workflow.lists import enabled, in_scope
from cellscribe.modules.workflow.problems import ALREADY_DECIDED, WITHHELD
from cellscribe.modules.workflow.reasons import RULES, reason_codes
from cellscribe.modules.workflow.records import Decided
from cellscribe.modules.workflow.repository import ApprovalRow
from cellscribe.modules.workflow.rules import Standing, load_people, refusal
from cellscribe.modules.workflow.schemas import Approval, DecisionBody
from cellscribe.modules.workflow.subjects import SubjectInfo, SubjectPort
from cellscribe.modules.workflow.views import approver_label, compose

CHANGED = "The item changed since you opened it. Read it again."


def refuse(code: str) -> ProblemError:
    return ProblemError(WITHHELD[code])


def check_capability(context: WorkspaceContext, row: ApprovalRow) -> None:
    capability = RULES[row.subject_type].capability
    if capability not in context.capabilities:
        roles = required_roles_text(capability)
        raise ProblemError(FORBIDDEN, extras=ProblemExtras(required_roles=roles))


def check_reasons(row: ApprovalRow, body: DecisionBody) -> None:
    errors: list[FieldError] = []
    if body.decision == "rejected":
        if body.reason_code not in reason_codes(row.subject_type):
            errors.append(FieldError(pointer="/reason_code", detail="Pick one of this type's reasons."))
        elif body.reason_code == "other" and not (body.note or "").strip():
            errors.append(FieldError(pointer="/note", detail="Say what is wrong when you pick Other."))
    elif body.reason_code is not None or body.note is not None:
        errors.append(FieldError(pointer="/reason_code", detail="Only a rejection has a reason."))
    if errors:
        raise ProblemError(VALIDATION, errors=errors)


async def verdict_of(
    session: AsyncSession, port: SubjectPort, row: ApprovalRow, info: SubjectInfo, body: DecisionBody
) -> None:
    verdict = await port.check(session, row.subject_id, body.content_hash)
    if verdict.reason == "superseded":
        raise refuse("superseded")
    held = info.number_check.held_back if info.number_check else 0
    if body.decision == "approved" and (verdict.reason == "figure_held" or held > 0):
        raise refuse("figure_held")
    if body.content_hash != info.content_hash or (body.decision == "approved" and not verdict.ok):
        raise ProblemError(CONTENT_CHANGED, CHANGED)


async def load(
    session: AsyncSession, context: WorkspaceContext, approval_id: UUID
) -> tuple[ApprovalRow, SubjectPort, SubjectInfo]:
    row = await repository.get(session, approval_id)
    if row is None or not in_scope(context, row) or not enabled(context, row.subject_type):
        raise ProblemError(NOT_FOUND)
    port = subjects.port_of(row.subject_type)
    info = None if port is None else (await port.describe(session, [row.subject_id])).get(row.subject_id)
    if port is None or info is None:
        raise ProblemError(NOT_FOUND)
    return row, port, info


async def lost_race(session: AsyncSession, approval_id: UUID) -> ProblemError:
    now = await repository.get(session, approval_id)
    if now is None or now.status != "pending" or await repository.lapsed(session, approval_id):
        return ProblemError(ALREADY_DECIDED)
    return ProblemError(CONTENT_CHANGED, CHANGED)


async def decided(
    session: AsyncSession, context: WorkspaceContext, approval_id: UUID, body: DecisionBody
) -> Approval:
    row, port, info = await load(session, context, approval_id)
    check_capability(context, row)
    if row.status != "pending" or await repository.lapsed(session, approval_id):
        raise ProblemError(ALREADY_DECIDED)
    people = await load_people(session)
    code = refusal(row, info, people, context.user_id)
    if code is not None:
        raise refuse(code)
    await verdict_of(session, port, row, info, body)
    check_reasons(row, body)
    outcome = (
        "rejected"
        if body.decision == "rejected"
        else ("edited" if context.user_id in info.editors else "approved")
    )
    reason = body.reason_code if outcome == "rejected" else None
    values = {
        "id": approval_id,
        "decision": outcome,
        "by": context.user_id,
        "reason": reason,
        "comment": body.note if outcome == "rejected" else None,
        "body_hash": body.content_hash,
    }
    if (await session.execute(repository.DECIDE, values)).first() is None:
        raise await lost_race(session, approval_id)
    sent = "approved" if outcome == "edited" else outcome
    made = Decided(row.id, row.subject_type, row.subject_id, sent, context.user_id, reason, body.content_hash)
    await announce_decision(session, row, info, made)
    done = await repository.get(session, approval_id)
    names = await repository.names(session)
    label = approver_label(row.subject_type, people, names)
    return compose(done or row, info, Standing([], []), label, names)


async def announce_decision(
    session: AsyncSession, row: ApprovalRow, info: SubjectInfo, made: Decided
) -> None:
    kind = subjects.decision_kind(row.subject_type)
    if kind is None:
        raise ProblemError(NOT_FOUND)
    payload = records.decision_payload(made, subjects.payload_key(row.subject_type))
    await records.enqueue_decision(session, kind, row.id, payload)
    await records.announce(session, EventType.APPROVAL_DECIDED, row.id)
    detail = {
        "subject_type": row.subject_type,
        "subject_id": str(row.subject_id),
        "outcome": made.outcome,
        "reason_code": made.reason_code,
        "decided_by": str(made.decided_by),
        "content_hash": made.content_hash,
        "version": info.version,
        "editors": sorted(str(u) for u in info.editors),
    }
    await records.write_audit(session, "approval.decided", f"approval:{row.id}", detail)


async def decide(
    context: WorkspaceContext, asked: RequestKey, approval_id: UUID, body: DecisionBody
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(200, await decided(session, context, approval_id, body))

    return await run_once(context, asked, work)


# decideApproval: the checks in the contract's order, one guarded update, then its job, event and audit.
