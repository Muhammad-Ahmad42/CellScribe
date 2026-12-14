from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

TYPES = (
    "kpi_report",
    "analysis_request",
    "complaint",
    "alarm_notice",
    "change_completed",
    "management_request",
    "unknown",
)
BY_TYPE = text(
    "SELECT CASE WHEN v.hold_id IS NOT NULL THEN 'unknown' "
    "ELSE COALESCE(r.email_type, v.email_type, 'unknown') END AS kind, count(*) AS emails, "
    "count(*) FILTER (WHERE p.state = 'sent' AND p.release = 'on_its_own') AS own, "
    "count(*) FILTER (WHERE p.state = 'sent' AND p.release = 'after_approval') AS approved "
    "FROM intake.email_view v LEFT JOIN LATERAL (SELECT x.email_type FROM agent.agent_run x "
    "WHERE x.message_id = v.id AND x.workspace_id = v.workspace_id "
    "ORDER BY x.attempt DESC LIMIT 1) r ON true "
    "LEFT JOIN LATERAL (SELECT y.state, y.release FROM agent.reply y WHERE y.message_id = v.id "
    "AND y.workspace_id = v.workspace_id AND y.kind = 'reply' ORDER BY y.created_at DESC LIMIT 1) p ON true "
    "WHERE v.workspace_id = core.current_workspace() AND v.received_at >= :start AND v.received_at < :end "
    "GROUP BY 1"
)
REPLIES = text(
    "SELECT count(*) FILTER (WHERE state = 'sent' AND release = 'on_its_own' "
    "AND sent_at >= :start AND sent_at < :end) AS own, "
    "count(*) FILTER (WHERE state = 'sent' AND release = 'after_approval' "
    "AND sent_at >= :start AND sent_at < :end) AS approved, "
    "count(*) FILTER (WHERE state = 'waiting') AS waiting "
    "FROM agent.reply WHERE workspace_id = core.current_workspace() AND kind = 'reply'"
)


@dataclass(frozen=True)
class TypeFigures:
    email_type: str
    count: int
    sent_on_its_own: int
    approved_then_sent: int


@dataclass(frozen=True)
class ReplyFigures:
    sent_on_its_own: int
    approved_then_sent: int
    waiting: int


async def emails_by_type(session: AsyncSession, start: datetime, end: datetime) -> list[TypeFigures]:
    rows = (await session.execute(BY_TYPE, {"start": start, "end": end})).all()
    found = {str(r.kind): TypeFigures(str(r.kind), int(r.emails), int(r.own), int(r.approved)) for r in rows}
    return [found.get(kind, TypeFigures(kind, 0, 0, 0)) for kind in TYPES]


async def reply_figures(session: AsyncSession, start: datetime, end: datetime) -> ReplyFigures:
    row = (await session.execute(REPLIES, {"start": start, "end": end})).one()
    return ReplyFigures(int(row.own), int(row.approved), int(row.waiting))


# The manager pages' reads of the email agent: emails by type and the replies sent in a period.
