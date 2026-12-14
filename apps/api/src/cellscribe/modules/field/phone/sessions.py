from datetime import datetime
from typing import Any
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.device import DeviceMember
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import etag
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once_as_person
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.field.phone import upload_queries as queries
from cellscribe.modules.field.phone.access import checked
from cellscribe.modules.field.phone.audit import audit, visit_target
from cellscribe.modules.field.phone.schemas_upload import FieldSessionCreate, UploadPoint
from cellscribe.modules.field.phone.schemas_visit import VisitFinish
from cellscribe.modules.field.phone.visits import read_one


def refused(pointer: str) -> ProblemError:
    return ProblemError(
        VALIDATION, errors=[FieldError(pointer=pointer, detail="is not known to this workspace")]
    )


def phase_of(visit: dict[str, Any], started: datetime) -> str | None:
    if visit["change_id"] is None:
        return None
    done = visit["done_at"]
    return "after" if done is not None and started >= done else "before"


def session_values(member: DeviceMember, body: FieldSessionCreate, phase: str | None) -> dict[str, object]:
    return {
        "id": body.id,
        "visit": body.visit_id,
        "device": member.caller.device_id,
        "plan": body.plan_id,
        "started": body.started_at,
        "ended": body.ended_at,
        "samples": body.expected.samples,
        "results": body.expected.results,
        "model": body.device.model,
        "os": body.device.os,
        "app": body.device.app_version,
        "server": body.server,
        "battery_start": body.battery.start_pct,
        "battery_end": body.battery.end_pct,
        "nr": body.nr_reporting,
        "phase": phase,
    }


def point_values(body: FieldSessionCreate, point: UploadPoint) -> dict[str, object]:
    return {
        "id": uuid7(),
        "visit": body.visit_id,
        "session": body.id,
        "point": point.id,
        "kind": point.kind,
        "number": point.number,
        "label": point.label,
        "lat": point.lat,
        "lon": point.lon,
        "taken": point.taken_at,
        "accuracy": point.accuracy_m,
        "distance": point.distance_m,
    }


async def store(session: AsyncSession, member: DeviceMember, body: FieldSessionCreate) -> Answer:
    me = member.caller.user_id
    held = await queries.first(session, queries.SESSION_BY_ID, {"id": body.id, "me": me})
    if held is None:
        visit = await queries.first(session, queries.VISIT_FOR_SESSION, {"id": body.visit_id, "me": me})
        if visit is None:
            raise refused("/visit_id")
        if await queries.first(session, queries.PLAN_EXISTS, {"id": body.plan_id}) is None:
            raise refused("/plan_id")
        values = session_values(member, body, phase_of(dict(visit), body.started_at))
        if await queries.inserted(session, queries.INSERT_SESSION, values) == 0:
            raise ProblemError(NOT_FOUND)
        for point in body.points:
            await queries.run(session, queries.INSERT_POINT, point_values(body, point))
        if visit["mine"]:
            await queries.run(session, queries.START_VISIT, {"id": body.visit_id})
        detail = {"visit_id": str(body.visit_id), "samples": str(body.expected.samples)}
        await audit(session, me, "field_session.received", f"field.session:{body.id}", detail)
    expected = (body.expected.samples, body.expected.results)
    return Answer(201, await queries.status_of(session, body.id, expected))


async def create_session(
    member: DeviceMember, workspace_id: UUID, asked: RequestKey, body: FieldSessionCreate
) -> JSONResponse:
    checked(member, workspace_id, Capability.FIELD_SESSIONS_RECORD)

    async def work(session: AsyncSession) -> Answer:
        return await store(session, member, body)

    caller = member.caller
    return await run_once_as_person(caller.sessions, caller.user_id, asked, work, workspace_id=workspace_id)


async def finish(session: AsyncSession, member: DeviceMember, visit_id: UUID, body: VisitFinish) -> Answer:
    me = member.caller.user_id
    locked = await queries.first(session, queries.FINISH_LOCK, {"id": visit_id, "me": me})
    if locked is None:
        raise ProblemError(NOT_FOUND)
    if locked["completed_at"] is None:
        await queries.run(session, queries.FINISH, {"id": visit_id, "at": body.finished_at})
        await audit(
            session,
            me,
            "visit.finished",
            visit_target(visit_id),
            {"finished_at": body.finished_at.isoformat()},
        )
    shown = await read_one(session, member, visit_id)
    return Answer(200, shown, {"ETag": etag(shown.version)})


async def finish_visit(
    member: DeviceMember, workspace_id: UUID, visit_id: UUID, asked: RequestKey, body: VisitFinish
) -> JSONResponse:
    checked(member, workspace_id, Capability.FIELD_SESSIONS_RECORD)

    async def work(session: AsyncSession) -> Answer:
        return await finish(session, member, visit_id, body)

    caller = member.caller
    return await run_once_as_person(caller.sessions, caller.user_id, asked, work, workspace_id=workspace_id)


# The phone's session create and visit finish, each in one idempotent transaction with its audit event.
