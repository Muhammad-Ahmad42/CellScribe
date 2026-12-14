from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy import TextClause
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.device import DeviceMember
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once_as_person
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.field.phone import upload_queries as queries
from cellscribe.modules.field.phone.access import checked
from cellscribe.modules.field.phone.batch_rows import result_row, sample_row
from cellscribe.modules.field.phone.batch_sql import RESULT_INSERT, SAMPLE_INSERT
from cellscribe.modules.field.phone.schemas_batch import SessionResultsBatch, SessionSamplesBatch
from cellscribe.modules.field.phone.schemas_upload import UploadAck


@dataclass(frozen=True)
class Plan:
    session_id: UUID
    batch_id: UUID
    root: str
    items: Sequence[Any]
    insert: TextClause
    build: Callable[[Any], dict[str, Any]]


def unknown_points(plan: Plan, known: set[UUID]) -> ProblemError | None:
    errors = [
        FieldError(pointer=f"/{plan.root}/{number}/point_id", detail="is not a point of this session")
        for number, item in enumerate(plan.items)
        if item.point_id is not None and item.point_id not in known
    ]
    return ProblemError(VALIDATION, errors=errors[:20]) if errors else None


async def receive(session: AsyncSession, member: DeviceMember, plan: Plan) -> Answer:
    values = {"id": plan.session_id, "me": member.caller.user_id}
    held = await queries.first(session, queries.SESSION_BY_ID, values)
    if held is None:
        raise ProblemError(NOT_FOUND)
    problem = unknown_points(plan, await queries.point_ids(session, plan.session_id))
    if problem is not None:
        raise problem
    rows = [plan.build(item) for item in plan.items]
    accepted = await queries.inserted(session, plan.insert, {"session": plan.session_id, "rows": rows})
    expected = (held["expected_samples"], held["expected_results"])
    status = await queries.status_of(session, plan.session_id, expected)
    return Answer(
        200,
        UploadAck(batch_id=plan.batch_id, accepted=accepted, duplicates=len(rows) - accepted, upload=status),
    )


async def send(member: DeviceMember, workspace_id: UUID, asked: RequestKey, plan: Plan) -> JSONResponse:
    checked(member, workspace_id, Capability.FIELD_SESSIONS_RECORD)

    async def work(session: AsyncSession) -> Answer:
        return await receive(session, member, plan)

    caller = member.caller
    return await run_once_as_person(caller.sessions, caller.user_id, asked, work, workspace_id=workspace_id)


async def send_samples(
    member: DeviceMember, workspace_id: UUID, asked: RequestKey, session_id: UUID, body: SessionSamplesBatch
) -> JSONResponse:
    plan = Plan(session_id, body.batch_id, "samples", body.samples, SAMPLE_INSERT, sample_row)
    return await send(member, workspace_id, asked, plan)


async def send_results(
    member: DeviceMember, workspace_id: UUID, asked: RequestKey, session_id: UUID, body: SessionResultsBatch
) -> JSONResponse:
    plan = Plan(session_id, body.batch_id, "results", body.results, RESULT_INSERT, result_row)
    return await send(member, workspace_id, asked, plan)


# The phone's two batch uploads: the session is the caller's, points are checked, items are idempotent by ID.
