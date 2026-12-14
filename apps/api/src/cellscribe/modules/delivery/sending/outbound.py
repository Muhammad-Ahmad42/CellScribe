from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession

ORGANISATION = text("SELECT core.current_organisation_id()")
INSERT = text(
    "INSERT INTO delivery.outbound (id, workspace_id, organisation_id, template, address, subject, list_id, "
    "report_id, invitation_id, occurrence, state) VALUES (:id, core.current_workspace(), :org, :template, "
    ":address, :subject, :list, :report, :invitation, :occurrence, :state) "
    "ON CONFLICT DO NOTHING RETURNING id"
)
GET = text(
    "SELECT id, template, address, subject, report_id, list_id, invitation_id, state, attempts "
    "FROM delivery.outbound "
    "WHERE workspace_id = core.current_workspace() AND id = :id FOR UPDATE"
)
CLAIM = text(
    "UPDATE delivery.outbound SET state = 'sending', attempts = attempts + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id AND state = 'queued' RETURNING id"
)
MARK_SENT = text(
    "UPDATE delivery.outbound SET state = 'sent', sent_at = now(), message_id = :message, last_error = NULL "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
MARK_BACK = text(
    "UPDATE delivery.outbound SET state = 'queued', last_error = :error "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
MARK_ENDED = text(
    "UPDATE delivery.outbound SET state = :state, failed_at = now(), last_error = :error "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
SUPPRESSED = text(
    "SELECT 1 FROM delivery.suppression WHERE workspace_id = core.current_workspace() AND address = :address"
)
SUPPRESS = text(
    "INSERT INTO delivery.suppression (workspace_id, address, reason, outbound_id) "
    "VALUES (core.current_workspace(), :address, :reason, :id) ON CONFLICT DO NOTHING"
)
OPEN_ROWS = text(
    "SELECT count(*) FILTER (WHERE state IN ('queued', 'sending')) AS open, "
    "count(*) FILTER (WHERE state = 'sent') AS sent, count(*) AS total FROM delivery.outbound "
    "WHERE workspace_id = core.current_workspace() AND report_id = :report"
)
PREFERENCE = text(
    "SELECT enabled FROM delivery.notification_preference WHERE workspace_id = core.current_workspace() "
    "AND user_id = :user AND event_kind = :kind AND channel = 'email'"
)
TOKEN = text("SELECT core.member_invitation_for_send(:id)")
MEMBERS = text("SELECT user_id, role, display_name, email FROM core.member_addresses()")


@dataclass(frozen=True)
class NewOutbound:
    id: UUID
    organisation_id: UUID
    template: str
    address: str
    subject: str
    occurrence: str
    state: str = "queued"
    report_id: UUID | None = None
    list_id: UUID | None = None
    invitation_id: UUID | None = None


async def organisation_id(session: AsyncSession) -> UUID:
    return UUID(str(await session.scalar(ORGANISATION)))


async def insert(session: AsyncSession, new: NewOutbound) -> UUID | None:
    values = {
        "id": new.id,
        "org": new.organisation_id,
        "template": new.template,
        "address": new.address,
        "subject": new.subject,
        "list": new.list_id,
        "report": new.report_id,
        "invitation": new.invitation_id,
        "occurrence": new.occurrence,
        "state": new.state,
    }
    found = await session.scalar(INSERT, values)
    return None if found is None else UUID(str(found))


async def get(session: AsyncSession, outbound_id: UUID) -> Mapping[str, Any] | None:
    row = (await session.execute(GET, {"id": outbound_id})).mappings().first()
    return None if row is None else dict(row)


async def claim(session: AsyncSession, outbound_id: UUID) -> bool:
    return await session.scalar(CLAIM, {"id": outbound_id}) is not None


async def mark_sent(session: AsyncSession, outbound_id: UUID, message_id: str) -> None:
    await session.execute(MARK_SENT, {"id": outbound_id, "message": message_id[:255]})


async def mark_back(session: AsyncSession, outbound_id: UUID, error: str) -> None:
    await session.execute(MARK_BACK, {"id": outbound_id, "error": error})


async def mark_ended(session: AsyncSession, outbound_id: UUID, state: str, error: str) -> None:
    await session.execute(MARK_ENDED, {"id": outbound_id, "state": state, "error": error})


async def is_suppressed(session: AsyncSession, address: str) -> bool:
    return await session.scalar(SUPPRESSED, {"address": address}) is not None


async def suppress(session: AsyncSession, address: str, reason: str, outbound_id: UUID) -> None:
    await session.execute(SUPPRESS, {"address": address, "reason": reason, "id": outbound_id})


async def report_rows(session: AsyncSession, report_id: UUID) -> tuple[int, int, int]:
    row = (await session.execute(OPEN_ROWS, {"report": report_id})).one()
    return int(row.open), int(row.sent), int(row.total)


async def email_enabled(session: AsyncSession, user_id: UUID, kind: str) -> bool:
    found = await session.scalar(PREFERENCE, {"user": user_id, "kind": kind})
    return True if found is None else bool(found)


async def members(session: AsyncSession) -> list[Mapping[str, Any]]:
    return [dict(each) for each in (await session.execute(MEMBERS)).mappings().all()]


async def invitation_token(session: AsyncSession, invitation_id: UUID) -> str:
    try:
        async with session.begin_nested():
            found = await session.scalar(TOKEN, {"id": invitation_id})
    except DBAPIError as error:
        raise LookupError("invitation") from error
    if not found:
        raise LookupError("invitation")
    return str(found)


# Delivery's outbound rows, suppression, preferences, member addresses and invitation tokens.
