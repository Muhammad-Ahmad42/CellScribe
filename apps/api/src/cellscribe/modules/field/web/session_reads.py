from typing import Literal, cast
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.authz.roles import Role
from cellscribe.core.problems import FORBIDDEN, NOT_FOUND, ProblemError
from cellscribe.core.zones import local_day
from cellscribe.modules.field.web import geometry, net_reads, session_repository, visit_repository
from cellscribe.modules.field.web.net_reads import CellPlace
from cellscribe.modules.field.web.schemas_common import PersonRef, TestPlan, VisitKind, WithheldAction
from cellscribe.modules.field.web.schemas_session import (
    FieldSession,
    SessionCell,
    SessionDevice,
    SessionRoute,
    SessionSite,
    SessionUploadStatus,
    SessionVisit,
)
from cellscribe.modules.field.web.session_repository import SessionHead
from cellscribe.modules.field.web.session_validation import validation_of
from cellscribe.modules.field.web.session_view import point_views, result_view
from cellscribe.modules.field.web.visit_reads import FORMER_MEMBER, member_names, workspace_zone
from cellscribe.modules.field.web.visit_repository import VisitRow

NOT_YOURS = "This session is not on one of your visits."
Phase = Literal["before", "after"] | None


async def opened(
    session: AsyncSession, context: WorkspaceContext, session_id: UUID
) -> tuple[SessionHead, VisitRow, list[CellPlace]]:
    head = await session_repository.head(session, session_id)
    if head is None or head.visit_id is None:
        raise ProblemError(NOT_FOUND)
    visit = await visit_repository.one_visit(session, head.visit_id, None)
    if visit is None:
        raise ProblemError(NOT_FOUND)
    if context.role is Role.FIELD_ENGINEER and visit.assignee_id != context.user_id:
        raise ProblemError(FORBIDDEN, NOT_YOURS)
    return head, visit, await net_reads.cells_by_id(session, visit.cell_ids)


def export_action(
    context: WorkspaceContext, arrived: bool
) -> tuple[list[Literal["export"]], list[WithheldAction]]:
    if Capability.FIELD_SESSIONS_EXPORT not in context.capabilities:
        roles = list(required_roles_text(Capability.FIELD_SESSIONS_EXPORT))
        reason = f"This needs the {' or '.join(roles)} role."
        return [], [
            WithheldAction(action="export", code="missing_capability", reason=reason, required_roles=roles)
        ]
    if not arrived:
        reason = "Nothing from this session has arrived yet."
        return [], [WithheldAction(action="export", code="nothing_arrived", reason=reason, required_roles=[])]
    return ["export"], []


def session_visit(visit: VisitRow, places: list[CellPlace], zone: ZoneInfo) -> SessionVisit:
    site = places[0] if places else None
    cells = [SessionCell(id=p.id, name=p.name, band=p.band, azimuth_deg=p.azimuth_deg) for p in places]
    where = SessionSite(
        code=(site.site_code if site else "") or "",
        lat=site.lat if site else None,
        lon=site.lon if site else None,
        cells=cells,
    )
    return SessionVisit(
        id=visit.id,
        day=local_day(visit.due_at, zone),
        kind=cast(VisitKind, visit.kind),
        reason=visit.reason,
        site=where,
    )


def phase_of(head: SessionHead) -> Phase:
    return "before" if head.phase == "before" else "after" if head.phase == "after" else None


async def build(session: AsyncSession, context: WorkspaceContext, session_id: UUID) -> FieldSession:
    head, visit, places = await opened(session, context, session_id)
    names = await member_names(session)
    zone, _ = await workspace_zone(session)
    samples, results, last = await session_repository.counts(session, session_id)
    points = await session_repository.points(session, session_id)
    serving = await session_repository.serving(session, session_id)
    rows = await session_repository.results(session, session_id)
    route = None
    if visit.where_kind == "route":
        fixes = await session_repository.track(session, session_id)
        route = SessionRoute(distance_m=geometry.length_m(fixes), sample_count=samples)
    given, withheld = export_action(context, bool(samples or results or points))
    return FieldSession(
        id=head.id,
        started_at=head.started_at,
        ended_at=head.ended_at,
        test_plan=TestPlan(id=visit.plan_id, name=visit.plan_name),
        where="route" if visit.where_kind == "route" else "points",
        phase=phase_of(head),
        visit=session_visit(visit, places, zone),
        recorded_by=PersonRef(id=head.user_id, name=names.get(head.user_id) or FORMER_MEMBER),
        device=SessionDevice(model=head.phone_model, os=head.os_version, app_version=head.app_version),
        upload=SessionUploadStatus(
            state="complete" if head.upload_state == "complete" else "receiving",
            samples_received=samples,
            results_received=results,
            last_received_at=last,
        ),
        points=point_views(points, serving, places, head.started_at),
        results=[result_view(row) for row in rows],
        nr_reporting="anchor_only" if head.nr_reporting == "anchor_only" else "full",
        route=route,
        validation=await validation_of(session, head, visit, names),
        allowed_actions=given,
        withheld_actions=withheld,
    )


# K14's one-session read: who recorded it, what arrived, its points, results, route and change validation.
