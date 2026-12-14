from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

CHANGE = text(
    "SELECT id, title, ticket_ref, status, planned_at, done_at, window_days FROM workflow.change "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
VERIFICATION = text(
    "SELECT id, verdict, computed_at, window_end FROM workflow.verification "
    "WHERE workspace_id = core.current_workspace() AND change_id = :id AND latest "
    "ORDER BY computed_at DESC LIMIT 1"
)
BASELINE = text(
    "SELECT s.started_at, COALESCE(s.ended_at, s.started_at), COALESCE(s.phone_model, d.model), "
    "COALESCE(s.os_version, d.os_version), s.server_name, n.display_name, "
    "(SELECT count(DISTINCT p.point_id) FROM field.point p WHERE p.workspace_id = s.workspace_id "
    "AND p.session_id = s.id) "
    "FROM field.session s JOIN field.visit v ON v.workspace_id = s.workspace_id AND v.id = s.visit_id "
    "JOIN field.device d ON d.id = s.device_id LEFT JOIN core.member_names() n ON n.user_id = d.user_id "
    "WHERE s.workspace_id = core.current_workspace() AND v.change_id = :id AND s.phase = 'before' "
    "ORDER BY s.started_at DESC LIMIT 1"
)


@dataclass(frozen=True)
class ChangeRow:
    id: UUID
    summary: str
    ticket_ref: str | None
    status: str
    planned_at: datetime | None
    done_at: datetime | None
    window_days: int


@dataclass(frozen=True)
class VerificationRow:
    id: UUID
    verdict: str
    decided_at: datetime
    window_end: object


@dataclass(frozen=True)
class BaselineRow:
    recorded_at: datetime
    ended_at: datetime
    phone_model: str
    os: str
    server: str | None
    by_name: str | None
    point_count: int


async def change_row(session: AsyncSession, change_id: UUID) -> ChangeRow | None:
    row = (await session.execute(CHANGE, {"id": change_id})).first()
    return None if row is None else ChangeRow(*row)


async def latest_verification(session: AsyncSession, change_id: UUID) -> VerificationRow | None:
    row = (await session.execute(VERIFICATION, {"id": change_id})).first()
    return None if row is None else VerificationRow(*row)


async def baseline_row(session: AsyncSession, change_id: UUID) -> BaselineRow | None:
    row = (await session.execute(BASELINE, {"id": change_id})).first()
    return None if row is None else BaselineRow(*row)


# Read-only views of a change for a visit: its row, latest verdict and the baseline session before it.
