from dataclasses import dataclass, field
from typing import Literal, cast
from uuid import UUID
from zoneinfo import ZoneInfo

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.zones import local_day
from cellscribe.modules.field.web.net_reads import CellPlace
from cellscribe.modules.field.web.schemas_common import (
    PersonRef,
    TestKind,
    TestPlan,
    VisitKind,
    VisitState,
    WithheldAction,
)
from cellscribe.modules.field.web.schemas_visit import (
    RoutePlace,
    Visit,
    VisitCell,
    VisitChangeDetail,
    VisitPoint,
    VisitRoute,
    VisitSession,
    VisitSite,
)
from cellscribe.modules.field.web.visit_repository import PointRow, SessionRow, VisitRow

FORMER_MEMBER = "Former member"
ALL_TESTS = ["download", "upload", "latency", "web"]
Action = Literal["assign", "reassign"]


@dataclass(frozen=True)
class VisitParts:
    cells: dict[int, CellPlace]
    sessions: list[SessionRow]
    points: list[PointRow]
    names: dict[UUID, str]
    changes: dict[UUID, VisitChangeDetail] = field(default_factory=dict)
    can_plan: bool = False


def visit_state(row: VisitRow, sessions: int) -> VisitState:
    if row.completed_at is not None:
        return "done"
    if sessions:
        return "in_progress"
    return "assigned" if row.assignee_id is not None else "not_assigned"


def missing_plan(action: str) -> WithheldAction:
    roles = list(required_roles_text(Capability.VISITS_PLAN))
    reason = f"This needs the {' or '.join(roles)} role."
    return WithheldAction(action=action, code="missing_capability", reason=reason, required_roles=roles)


def actions(row: VisitRow, sessions: int, can_plan: bool) -> tuple[list[Action], list[WithheldAction]]:
    action: Action = "reassign" if row.assignee_id is not None else "assign"
    if row.completed_at is not None:
        return [], []
    if not can_plan:
        return [], [missing_plan(action)]
    if sessions:
        reason = "This visit has sessions already."
        return [], [WithheldAction(action=action, code="has_sessions", reason=reason, required_roles=[])]
    return [action], []


def cell_view(place: CellPlace) -> VisitCell:
    return VisitCell(
        id=place.id,
        name=place.name,
        sector=max(place.sector or 1, 1),
        band=place.band,
        pci=place.pci,
        azimuth_deg=place.azimuth_deg,
        lat=place.lat,
        lon=place.lon,
        open_issue=None,
    )


def route_view(route: dict[str, object] | None) -> VisitRoute | None:
    raw = None if not route else route.get("path")
    if not isinstance(raw, list) or len(raw) < 2 or route is None:
        return None
    length = route.get("length_m")
    return VisitRoute(
        length_m=int(length) if isinstance(length, int | float) else 0,
        path=[RoutePlace(lat=float(item["lat"]), lon=float(item["lon"])) for item in raw],
    )


def session_view(row: SessionRow) -> VisitSession:
    return VisitSession(
        id=row.id,
        started_at=row.started_at,
        ended_at=row.ended_at,
        upload="complete" if row.upload_state == "complete" else "receiving",
        phase="before" if row.phase == "before" else "after" if row.phase == "after" else None,
        last_received_at=row.last_received_at,
    )


def point_view(row: PointRow) -> VisitPoint:
    return VisitPoint(
        id=row.point_id, number=row.number, label=row.label, lat=row.lat, lon=row.lon, radius_m=row.radius_m
    )


def site_view(places: list[CellPlace], row: VisitRow) -> VisitSite:
    site = next((p for p in places if p.site_id == row.site_id), places[0] if places else None)
    if site is None:
        return VisitSite(code="", lat=None, lon=None)
    return VisitSite(code=site.site_code or "", lat=site.lat, lon=site.lon)


def assignee_view(row: VisitRow, names: dict[UUID, str]) -> PersonRef | None:
    if row.assignee_id is None:
        return None
    return PersonRef(id=row.assignee_id, name=names.get(row.assignee_id) or FORMER_MEMBER)


def visit_view(row: VisitRow, parts: VisitParts, zone: ZoneInfo) -> Visit:
    places = [parts.cells[cell] for cell in row.cell_ids if cell in parts.cells]
    mine = [s for s in parts.sessions if s.visit_id == row.id]
    points = [p for p in parts.points if p.visit_id == row.id]
    given, withheld = actions(row, len(mine), parts.can_plan)
    return Visit(
        id=row.id,
        day=local_day(row.due_at, zone),
        due_at=row.due_at,
        finished_at=row.completed_at,
        site=site_view(places, row),
        cells=[cell_view(p) for p in places],
        kind=cast(VisitKind, row.kind),
        reason=row.reason,
        complaint=None,
        change=None if row.change_id is None else parts.changes.get(row.change_id),
        test_plan=TestPlan(id=row.plan_id, name=row.plan_name),
        tests=cast(list[TestKind], row.tests or ALL_TESTS),
        where="route" if row.where_kind == "route" else "points",
        point_count=len(points),
        points=[point_view(p) for p in points],
        route=route_view(row.route),
        state=visit_state(row, len(mine)),
        assignee=assignee_view(row, parts.names),
        sessions=[session_view(s) for s in mine],
        version=row.version,
        allowed_actions=list(given),
        withheld_actions=withheld,
    )


# Builds the contract's Visit from a visit row, its cells, sessions, points and change, with its actions.
