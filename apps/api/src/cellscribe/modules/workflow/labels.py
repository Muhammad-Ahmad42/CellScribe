from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.ai.service import write_label
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.analysis.service import CauseLabel, causes_by_family
from cellscribe.modules.workflow import records, repository
from cellscribe.modules.workflow.problems import ISSUE_SUPERSEDED

CODE = r"^[a-z0-9]+(?:_[a-z0-9]+)*$"
Verdict = Literal["accepted", "rejected", "not_sure"]


class CauseLabelRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    cause_code: str = Field(pattern=CODE, max_length=64)
    verdict: Verdict
    right_cause_code: str | None = Field(default=None, pattern=CODE, max_length=64)
    note: str | None = Field(default=None, max_length=500)


@dataclass(frozen=True)
class IssueState:
    superseded: bool
    cause_codes: frozenset[str]
    catalogue: frozenset[str]


async def issue_state(session: AsyncSession, issue_id: UUID) -> IssueState | None:
    row = await analysis.issue_row(session, issue_id)
    if row is None:
        return None
    causes = frozenset(str(each["code"]) for each in await analysis.cause_rows(session, issue_id))
    every = frozenset(code for codes in (await causes_by_family(session)).values() for code in codes)
    gone = row["run_superseded"] is not None or row["run_state"] == "superseded"
    return IssueState(gone, causes, every)


def shape_errors(body: CauseLabelRequest) -> list[FieldError]:
    right = body.right_cause_code
    if body.verdict == "rejected" and right is None:
        return [FieldError(pointer="/right_cause_code", detail="Name the right cause when you reject one.")]
    if body.verdict != "rejected" and right is not None:
        return [FieldError(pointer="/right_cause_code", detail="Only a rejection names a right cause.")]
    if right == body.cause_code:
        return [FieldError(pointer="/right_cause_code", detail="The right cause is not the rejected one.")]
    return []


def state_errors(body: CauseLabelRequest, state: IssueState) -> list[FieldError]:
    found: list[FieldError] = []
    if body.cause_code not in state.cause_codes:
        found.append(FieldError(pointer="/cause_code", detail="This is not one of the issue's causes."))
    right = body.right_cause_code
    if right is not None and right not in state.cause_codes and right not in state.catalogue:
        found.append(FieldError(pointer="/right_cause_code", detail="This cause is not in the catalogue."))
    return found


async def labelled(
    session: AsyncSession, context: WorkspaceContext, issue_id: UUID, body: CauseLabelRequest
) -> CauseLabel:
    errors = shape_errors(body)
    state = await issue_state(session, issue_id)
    if state is None:
        raise ProblemError(NOT_FOUND)
    if state.superseded:
        raise ProblemError(ISSUE_SUPERSEDED)
    errors += state_errors(body, state)
    if errors:
        raise ProblemError(VALIDATION, errors=errors)
    await write_label(
        session,
        issue_id,
        body.cause_code,
        body.verdict,
        None,
        body.note,
        context.user_id,
        right_cause_code=body.right_cause_code,
    )
    await append_event(session, OutboxEvent(EventType.CAUSE_LABELLED, "cause", str(issue_id)))
    detail = {
        "cause_code": body.cause_code,
        "verdict": body.verdict,
        "right_cause_code": body.right_cause_code,
    }
    await records.write_audit(session, "cause.labelled", f"issue:{issue_id}", detail)
    return await shown(session, context, body)


async def shown(session: AsyncSession, context: WorkspaceContext, body: CauseLabelRequest) -> CauseLabel:
    names = await repository.names(session)
    return CauseLabel.model_validate(
        {
            "cause_code": body.cause_code,
            "verdict": body.verdict,
            "right_cause_code": body.right_cause_code,
            "by_name": names.get(context.user_id) or "Former member",
            "by_you": True,
            "at": datetime.now(UTC),
        }
    )


router = APIRouter(tags=["worklist"])
Labeller = Annotated[WorkspaceContext, Depends(require(Capability.ISSUES_LABEL))]
IssueId = Annotated[UUID, Path(alias="issueId", description="The issue's ID.")]


@router.post(
    "/issues/{issueId}/labels",
    operation_id="labelIssueCause",
    response_model=CauseLabel,
    status_code=201,
    summary="Give a verdict on one of an issue's causes",
    description=(
        "Adds a label, never edits one. A superseded issue answers 409; a rejection names the right cause. "
        "Writes the event cause.labelled and an audit event of that name. Needs issues.label."
    ),
)
async def label_issue_cause(
    context: Labeller,
    asked: Annotated[RequestKey, Depends(request_key)],
    issue_id: IssueId,
    body: CauseLabelRequest,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(201, await labelled(session, context, issue_id, body))

    return await run_once(context, asked, work)


# labelIssueCause: the verdict's checks, the label through ai's port, the live event and the audit event.
