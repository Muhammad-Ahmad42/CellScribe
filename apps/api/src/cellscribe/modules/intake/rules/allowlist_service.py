from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, FieldError, ProblemError
from cellscribe.modules.intake.people import member_names, person_of
from cellscribe.modules.intake.rules import allowlist_repository as repository
from cellscribe.modules.intake.rules.allowlist_repository import EntryRow, NewEntry
from cellscribe.modules.intake.rules.allowlist_schemas import SenderEntry, SenderEntryCreate, SenderEntryPage
from cellscribe.modules.intake.rules.cursor import decode_cursor, encode_cursor
from cellscribe.modules.intake.rules.problems import SENDER_ALREADY_ALLOWED
from cellscribe.modules.intake.rules.shared import WithheldAction, missing_capability, write_audit

ALREADY_DETAIL = "That sender is already on the allowlist."


def entry_view(row: EntryRow, names: dict[UUID, str]) -> SenderEntry:
    return SenderEntry(
        id=row.id,
        pattern=row.pattern,
        kind="domain" if row.kind == "domain" else "address",
        note=row.note,
        added_by=person_of(names, row.added_by),
        added_at=row.added_at,
    )


def _withheld(context: WorkspaceContext) -> list[WithheldAction]:
    if Capability.AGENT_SETTINGS_MANAGE in context.capabilities:
        return []
    what = "change the allowlist"
    return [
        missing_capability(action, Capability.AGENT_SETTINGS_MANAGE, what) for action in ("add", "remove")
    ]


async def list_senders(context: WorkspaceContext, limit: int, cursor: str | None) -> SenderEntryPage:
    after = decode_cursor(cursor)
    async with context.transaction() as session:
        rows = await repository.entries(session, after, limit + 1)
        names = await member_names(session)
    shown = rows[:limit]
    following = encode_cursor(shown[-1].added_at, shown[-1].id) if len(rows) > limit else None
    return SenderEntryPage(
        data=[entry_view(row, names) for row in shown],
        next_cursor=following,
        withheld_actions=_withheld(context),
    )


def kind_of(pattern: str) -> str:
    return "domain" if pattern.startswith("@") else "address"


async def add_pattern(
    session: AsyncSession, context: WorkspaceContext, pattern: str, note: str | None, action: str
) -> tuple[SenderEntry, bool]:
    found = pattern.lower()
    created = await repository.insert(
        session, NewEntry(uuid7(), found, kind_of(found), note, context.user_id)
    )
    row = created or await repository.by_pattern(session, found)
    if row is None:
        raise ProblemError(NOT_FOUND)
    if created is not None:
        await write_audit(session, action, f"intake.sender_allowlist:{row.id}", {"kind": row.kind})
    return entry_view(row, await member_names(session)), created is not None


async def add_sender(
    session: AsyncSession, context: WorkspaceContext, body: SenderEntryCreate
) -> SenderEntry:
    note = body.note or None
    entry, created = await add_pattern(session, context, body.pattern, note, "sender.allowed")
    if not created:
        error = FieldError(pointer="/pattern", detail=ALREADY_DETAIL)
        raise ProblemError(SENDER_ALREADY_ALLOWED, ALREADY_DETAIL, [error])
    return entry


async def remove_sender(context: WorkspaceContext, entry_id: UUID) -> None:
    async with context.transaction() as session:
        removed = await repository.delete(session, entry_id)
        if removed is None:
            raise ProblemError(NOT_FOUND)
        await write_audit(
            session, "sender.removed", f"intake.sender_allowlist:{entry_id}", {"kind": removed[1]}
        )


# The allowlist's rules: a page, adding (never twice), removing, and the exact-address add F7 reuses.
