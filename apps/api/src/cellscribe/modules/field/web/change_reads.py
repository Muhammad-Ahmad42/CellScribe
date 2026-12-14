from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.workflow.service import ChangeRow, VerificationRow, change_row, latest_verification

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
class BaselineRow:
    recorded_at: datetime
    ended_at: datetime
    phone_model: str
    os: str
    server: str | None
    by_name: str | None
    point_count: int


async def baseline_row(session: AsyncSession, change_id: UUID) -> BaselineRow | None:
    row = (await session.execute(BASELINE, {"id": change_id})).first()
    return None if row is None else BaselineRow(*row)


__all__ = ["BaselineRow", "ChangeRow", "VerificationRow", "baseline_row", "change_row", "latest_verification"]


# Field's baseline session read, and its handle on workflow's published change and verdict reads.
