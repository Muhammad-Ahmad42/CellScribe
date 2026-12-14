from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import check_release
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.etags import IfMatch, etag, require_match, require_updated
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, ProblemError, ProblemType
from cellscribe.core.releases import FlagName
from cellscribe.modules.field.web import visit_checks, visit_repository
from cellscribe.modules.field.web.proposals import ProposedPoint
from cellscribe.modules.field.web.schemas_visit import Visit, VisitAssignment, VisitCreate
from cellscribe.modules.field.web.visit_reads import build_parts, member_names, workspace_zone
from cellscribe.modules.field.web.visit_view import FORMER_MEMBER, visit_view

VISIT_HAS_SESSIONS = ProblemType("/problems/visit-has-sessions", "The visit has sessions", 409)
POINT_RADIUS_M = 50


async def read_back(session: AsyncSession, context: WorkspaceContext, visit_id: UUID) -> Visit:
    row = await visit_repository.one_visit(session, visit_id, None)
    if row is None:
        raise ProblemError(NOT_FOUND)
    zone, _ = await workspace_zone(session)
    return visit_view(row, await build_parts(session, context, [row]), zone)


async def store_points(session: AsyncSession, visit_id: UUID, points: list[ProposedPoint]) -> None:
    for number, point in enumerate(points, start=1):
        await visit_repository.insert_point(
            session,
            {
                "id": uuid7(),
                "visit": visit_id,
                "point": point.id,
                "number": number,
                "label": f"Point {number}",
                "lat": point.lat,
                "lon": point.lon,
                "radius": POINT_RADIUS_M,
            },
        )


def visit_values(visit_id: UUID, body: VisitCreate, site: UUID | None, tests: list[str]) -> dict[str, object]:
    return {
        "id": visit_id,
        "assignee": body.assignee_id,
        "reason": body.reason,
        "origin": visit_checks.KINDS_ORIGIN.get(body.kind, "manual"),
        "change": body.change_id,
        "site": site,
        "cells": body.cell_ids,
        "state": "assigned" if body.assignee_id else "not_assigned",
        "due": body.due_at,
        "kind": body.kind,
        "plan": body.test_plan_id,
        "tests": tests,
        "where": body.where,
    }


async def planned(context: WorkspaceContext, session: AsyncSession, body: VisitCreate) -> Answer:
    await visit_checks.checked_day(session, body.due_at)
    places = await visit_checks.checked_cells(session, body.cell_ids)
    await visit_checks.checked_assignee(session, body.assignee_id)
    await visit_checks.checked_change(session, body)
    tests = await visit_checks.checked_tests(session, body.test_plan_id)
    points = visit_checks.chosen_points(body, places)
    visit_id = uuid7()
    await visit_repository.insert_visit(session, visit_values(visit_id, body, places[0].site_id, tests))
    await store_points(session, visit_id, points)
    detail = {"kind": body.kind, "cells": body.cell_ids, "assignee_id": str(body.assignee_id or "")}
    await visit_repository.audit(session, "visit.planned", f"field.visit:{visit_id}", detail)
    shown = await read_back(session, context, visit_id)
    return Answer(201, shown, {"ETag": etag(shown.version)})


async def plan_visit(context: WorkspaceContext, asked: RequestKey, body: VisitCreate) -> JSONResponse:
    if body.kind == "change":
        check_release(FlagName.CHANGES, context.overrides)

    async def work(session: AsyncSession) -> Answer:
        return await planned(context, session, body)

    return await run_once(context, asked, work)


async def assigned(
    context: WorkspaceContext, session: AsyncSession, visit_id: UUID, body: VisitAssignment, expected: IfMatch
) -> Answer:
    row = await visit_repository.one_visit(session, visit_id, None)
    if row is None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, row.version)
    await visit_checks.checked_assignee(session, body.assignee_id)
    if await visit_repository.session_count(session, visit_id) or row.completed_at is not None:
        who = (await member_names(session)).get(row.assignee_id) if row.assignee_id else None
        detail = f"This visit has sessions now, so it stays with {who or FORMER_MEMBER}."
        raise ProblemError(VISIT_HAS_SESSIONS, detail)
    changed = await visit_repository.assign(session, visit_id, body.assignee_id, expected.allowed())
    require_updated(1 if changed else 0)
    previous = str(row.assignee_id or "")
    detail_out = {
        "assignee_id": str(body.assignee_id),
        "previous": previous,
        "previous_assignee_id": previous,
    }
    await visit_repository.audit(session, "visit.assigned", f"field.visit:{visit_id}", detail_out)
    shown = await read_back(session, context, visit_id)
    return Answer(200, shown, {"ETag": etag(shown.version)})


async def assign_visit(
    context: WorkspaceContext, asked: RequestKey, visit_id: UUID, body: VisitAssignment, expected: IfMatch
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await assigned(context, session, visit_id, body, expected)

    return await run_once(context, asked, work)


# K13's two writes: plan a visit with its points, and assign or reassign it, each idempotent and audited.
