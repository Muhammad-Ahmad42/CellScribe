from collections.abc import Collection, Mapping
from dataclasses import dataclass, field
from datetime import timedelta
from typing import Literal
from uuid import UUID
from zoneinfo import ZoneInfo

from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.field.phone.schemas_visit import (
    PersonRef,
    SiteRef,
    TestKind,
    TestPlanRef,
    VisitCell,
    VisitOut,
    VisitPoint,
    VisitRoute,
    VisitSession,
    WithheldAction,
)
from cellscribe.modules.field.phone.visit_queries import Row

ALL_TESTS: list[TestKind] = ["download", "upload", "latency", "web"]
Action = Literal["record", "finish"]


@dataclass
class Parts:
    names: Mapping[UUID, str]
    cells: Mapping[int, Row]
    changes: Mapping[UUID, Row]
    sessions: dict[UUID, list[Row]] = field(default_factory=dict)
    points: dict[UUID, list[Row]] = field(default_factory=dict)


def cell_of(row: Row, site: Row) -> VisitCell:
    return VisitCell(
        id=row["id"],
        name=row["name"],
        sector=max(1, row["sector"] or 1),
        band=row["band"],
        pci=row["pci"],
        azimuth_deg=row["azimuth_deg"],
        lat=site["site_lat"],
        lon=site["site_lon"],
        open_issue=None,
    )


def change_of(row: Row | None) -> dict[str, object] | None:
    if row is None:
        return None
    done = row["done_at"]
    end = done + timedelta(days=row["window_days"]) if done is not None else None
    return {
        "id": str(row["id"]),
        "summary": row["title"],
        "ticket_ref": row["ticket_ref"],
        "status": row["status"],
        "planned_at": row["planned_at"].isoformat() if row["planned_at"] else None,
        "done_at": done.isoformat() if done else None,
        "after_window_end": end.isoformat() if end else None,
        "window_days": row["window_days"],
        "phase": "validation" if row["status"] == "done" else "baseline",
        "baseline": None,
        "verdict": None,
    }


def session_of(row: Row) -> VisitSession:
    return VisitSession(
        id=row["id"],
        started_at=row["started_at"],
        ended_at=row["ended_at"],
        upload=row["upload_state"],
        phase=row["phase"],
        last_received_at=row["ended_at"] or row["started_at"],
    )


def actions_of(row: Row, held: Collection[Capability]) -> tuple[list[Action], list[WithheldAction]]:
    if Capability.FIELD_SESSIONS_RECORD not in held:
        why = WithheldAction(
            action="record",
            code="missing_capability",
            reason="Your role can't record tests",
            required_roles=["Field engineer"],
        )
        return [], [why]
    return ([] if row["completed_at"] is not None else ["record", "finish"]), []


def visit_of(row: Row, parts: Parts, zone: ZoneInfo, held: Collection[Capability]) -> VisitOut:
    when = row["due_at"] or row["created_at"]
    points = [
        VisitPoint(id=p["point_id"], **{k: p[k] for k in ("number", "label", "lat", "lon", "radius_m")})
        for p in parts.points.get(row["id"], [])
    ]
    cells = [cell_of(parts.cells[c], row) for c in row["cell_ids"] if c in parts.cells]
    allowed, withheld = actions_of(row, held)
    assignee = row["assignee_id"]
    return VisitOut(
        id=row["id"],
        day=when.astimezone(zone).date(),
        due_at=when,
        finished_at=row["completed_at"],
        site=SiteRef(code=row["site_code"] or "", lat=row["site_lat"], lon=row["site_lon"]),
        cells=cells,
        kind=row["kind"],
        reason=row["reason"] or "Site visit",
        change=change_of(parts.changes.get(row["change_id"])),
        test_plan=TestPlanRef(id=row["test_plan_id"] or row["id"], name=row["plan_name"] or "Standard test"),
        tests=list(row["tests"]) or list(ALL_TESTS),
        where=row["where_kind"],
        point_count=len(points),
        points=points,
        route=VisitRoute.model_validate(row["route"]) if row["route"] else None,
        state=row["state"],
        assignee=PersonRef(id=assignee, name=parts.names.get(assignee, "")) if assignee else None,
        sessions=[session_of(s) for s in parts.sessions.get(row["id"], [])],
        version=row["version"],
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


# Builds the contract's Visit from the visit row and the parts read for it, with no database access.
