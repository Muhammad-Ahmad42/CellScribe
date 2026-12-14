from dataclasses import dataclass
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.roles import Role
from cellscribe.core.text.escaping import escape_line
from cellscribe.core.zones import day_start, zone_on
from cellscribe.modules.agent import cursor
from cellscribe.modules.agent.schemas_replies import SentReply, SentReplyPage
from cellscribe.modules.intake import service as intake

EXPORT_LIMIT = 10000
SENT = text(
    "SELECT p.id, p.kind, p.release, p.sent_at, p.message_id, m.from_addr, "
    "coalesce(m.subject, '') AS subject, "
    "coalesce(t.subject, '') AS thread_subject, d.subject AS reply_subject, a.decided_by "
    "FROM agent.reply p JOIN intake.mail_message m "
    "ON m.id = p.message_id AND m.workspace_id = p.workspace_id "
    "JOIN intake.mail_thread t ON t.id = m.thread_id AND t.workspace_id = m.workspace_id "
    "LEFT JOIN LATERAL (SELECT subject FROM agent.draft x WHERE x.reply_id = p.id "
    "ORDER BY draft_version DESC LIMIT 1) d ON true "
    "LEFT JOIN workflow.approval a ON a.id = p.approval_id AND a.workspace_id = p.workspace_id "
    "WHERE p.workspace_id = core.current_workspace() AND p.state = 'sent' "
    "AND (CAST(:kinds AS text[]) IS NULL OR p.kind = ANY(CAST(:kinds AS text[]))) "
    "AND (CAST(:release AS text) IS NULL OR p.release = :release) "
    "AND (CAST(:start AS timestamptz) IS NULL OR (p.sent_at >= :start AND p.sent_at < :end)) "
    "AND (CAST(:at AS timestamptz) IS NULL OR (p.sent_at, p.id) < (:at, :last)) "
    "ORDER BY p.sent_at DESC, p.id DESC LIMIT :size"
)


@dataclass(frozen=True)
class SentFilters:
    release: str | None = None
    kinds: tuple[str, ...] = ()
    day: date | None = None


async def _rows(
    session: AsyncSession, filters: SentFilters, after: tuple[object, UUID | None], size: int
) -> list[dict[str, object]]:
    values: dict[str, object] = {
        "kinds": list(filters.kinds) or None,
        "release": filters.release,
        "start": None,
        "end": None,
        "at": after[0],
        "last": after[1],
        "size": size,
    }
    if filters.day is not None:
        next_day = filters.day + timedelta(days=1)
        values["start"] = day_start(filters.day, await zone_on(session, filters.day))
        values["end"] = day_start(next_day, await zone_on(session, next_day))
    return [dict(each) for each in (await session.execute(SENT, values)).mappings().all()]


def masked(kind: str, address: str) -> str:
    return "Complaint recipient" if kind == "complaint_reply" else escape_line(address, 320)


def sent_of(found: dict[str, object], names: dict[UUID, str]) -> SentReply:
    kind, by = str(found["kind"]), found["decided_by"]
    approver = None
    if isinstance(by, UUID):
        approver = intake.person_of(names, by).model_dump(mode="json")
    return SentReply.model_validate(
        {
            "id": found["id"],
            "subject": escape_line(str(found["reply_subject"] or "Reply"), 300),
            "thread_subject": escape_line(str(found["thread_subject"] or found["subject"]), 300),
            "kind": kind,
            "recipients": [{"kind": "person", "label": masked(kind, str(found["from_addr"])), "count": 1}],
            "release": "on_its_own" if found["release"] == "on_its_own" else "approved",
            "approver": approver,
            "sent_at": found["sent_at"],
            "email_id": found["message_id"],
        }
    )


def _closed_to_care(context: WorkspaceContext) -> bool:
    return context.role == Role.CARE_AGENT


async def list_sent(
    session: AsyncSession, context: WorkspaceContext, filters: SentFilters, page: str | None, limit: int
) -> SentReplyPage:
    if _closed_to_care(context):
        return SentReplyPage(data=[], next_cursor=None, stale=None)
    after = cursor.decode(page) or (None, None)
    rows = await _rows(session, filters, after, limit + 1)
    names = await intake.member_names(session)
    shown = [sent_of(each, names) for each in rows[:limit]]
    more = len(rows) > limit
    return SentReplyPage(
        data=shown,
        next_cursor=cursor.encode(shown[-1].sent_at, shown[-1].id) if more else None,
        stale=None,
    )


async def export_rows(
    session: AsyncSession, context: WorkspaceContext, filters: SentFilters
) -> list[SentReply] | None:
    if _closed_to_care(context):
        return []
    rows = await _rows(session, filters, (None, None), EXPORT_LIMIT + 1)
    if len(rows) > EXPORT_LIMIT:
        return None
    names = await intake.member_names(session)
    return [sent_of(each, names) for each in rows]


# The sent-reply reads: F6's list and its export rows, complaint recipients masked, care agents shut out.
