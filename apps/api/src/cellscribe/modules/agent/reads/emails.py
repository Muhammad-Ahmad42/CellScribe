from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.text.escaping import escape_line
from cellscribe.core.zones import day_start, local_day, zone_on
from cellscribe.modules.agent import cursor, settings
from cellscribe.modules.agent.reads import state
from cellscribe.modules.agent.schemas_emails import (
    EmailListItem,
    EmailPage,
    EmailSummary,
    Outcomes,
    Sender,
    TypeCount,
)
from cellscribe.modules.agent.texts import RULE_LABELS

TYPES = (
    "kpi_report",
    "analysis_request",
    "complaint",
    "alarm_notice",
    "change_completed",
    "management_request",
    "unknown",
)
CHUNK = 200
MAX_CHUNKS = 25
SUBJECT_LIMIT = 300
RULES = text("SELECT email_type, rule FROM agent.release_rule WHERE workspace_id = core.current_workspace()")
ANY = text("SELECT EXISTS (SELECT 1 FROM intake.email_view WHERE workspace_id = core.current_workspace())")


@dataclass(frozen=True)
class Filters:
    day: date | None = None
    email_type: str | None = None
    state: str | None = None


def sender_of(row: state.EmailRow) -> Sender:
    name = escape_line(row.from_name, 200) if row.from_name else None
    return Sender(name=name or None, address=escape_line(row.from_addr, 320))


def item_of(row: state.EmailRow) -> EmailListItem:
    shown, detail = state.state_of(row)
    return EmailListItem.model_validate(
        {
            "id": row.id,
            "thread_id": row.thread_id,
            "received_at": row.received_at,
            "sender": sender_of(row),
            "subject": "" if row.hold_id else escape_line(row.subject or "", SUBJECT_LIMIT),
            "email_type": state.type_of(row),
            "confidence": state.confidence_of(row),
            "unclassified_reason": state.unclassified(row),
            "attachment_count": row.attachment_count,
            "state": shown,
            "state_detail": detail,
        }
    )


async def _window(
    session: AsyncSession, day: date | None, after: tuple[datetime, UUID] | None, size: int
) -> list[state.EmailRow]:
    clauses: list[str] = ["v.workspace_id = core.current_workspace()"]
    values: dict[str, object] = {"size": size}
    if day is not None:
        first, last = day_start(day, await zone_on(session, day)), day + timedelta(days=1)
        values |= {"start": first, "end": day_start(last, await zone_on(session, last))}
        clauses.append("v.received_at >= :start AND v.received_at < :end")
    if after is not None:
        values |= {"at": after[0], "last": after[1]}
        clauses.append("(v.received_at, v.id) < (:at, :last)")
    order = " ORDER BY v.received_at DESC, v.id DESC LIMIT :size"
    rows = (await session.execute(state.email_sql(" AND ".join(clauses) + order), values)).mappings().all()
    return [state.EmailRow(**dict(each)) for each in rows]


def _wanted(item: EmailListItem, filters: Filters) -> bool:
    return filters.email_type in (None, item.email_type) and filters.state in (None, item.state)


async def list_emails(session: AsyncSession, filters: Filters, page: str | None, limit: int) -> EmailPage:
    after, found = cursor.decode(page), []
    for _ in range(MAX_CHUNKS):
        rows = await _window(session, filters.day, after, CHUNK)
        found += [built for built in map(item_of, rows) if _wanted(built, filters)]
        if len(found) > limit or len(rows) < CHUNK:
            break
        after = (rows[-1].received_at, rows[-1].id)
    shown = found[:limit]
    more = len(found) > limit and bool(shown)
    next_cursor = cursor.encode(shown[-1].received_at, shown[-1].id) if more else None
    return EmailPage(data=shown, next_cursor=next_cursor)


def _outcomes(items: list[EmailListItem]) -> Outcomes:
    def count(shown: str) -> int:
        return len([each for each in items if each.state == shown])

    own = [each for each in items if each.state_detail["code"] == "on_its_own"]
    return Outcomes(
        sent_on_its_own=len(own),
        waiting=count("waiting"),
        quarantined=count("quarantined"),
        failed=count("failed"),
    )


async def summary(session: AsyncSession, day: date | None) -> EmailSummary:
    now = datetime.now(UTC)
    shown_day = day or local_day(now, await zone_on(session, now.date()))
    items = [item_of(each) for each in await _window(session, shown_day, None, 5000)]
    rules = {str(kind): str(rule) for kind, rule in (await session.execute(RULES)).all()}
    since = [e.state_detail["waiting_since"] for e in items if e.state == "waiting"]
    waiting = [value for value in since if isinstance(value, datetime)]
    found = await settings.ensure_settings(session)
    return EmailSummary.model_validate(
        {
            "day": shown_day,
            "total": len(items),
            "by_type": [
                TypeCount.model_validate(
                    {
                        "email_type": kind,
                        "count": len([e for e in items if e.email_type == kind]),
                        "rule_label": RULE_LABELS[rules.get(kind, "hand_over")],
                    }
                )
                for kind in TYPES
            ],
            "outcomes": _outcomes(items),
            "oldest_waiting_since": min(waiting) if waiting else None,
            "autonomy": found.autonomy,
            "has_any_email": bool(await session.scalar(ANY)),
            "stale": None,
            "checked_at": now,
        }
    )


# The email reads: the day's summary and the list with its filters and cursor.
