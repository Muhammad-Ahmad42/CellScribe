import os
from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.database_errors import database_cause
from cellscribe.core.etags import IfMatch, etag
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.problems import CONTENT_CHANGED, NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.admin.support import repository
from cellscribe.modules.admin.support.repository import GrantRow
from cellscribe.modules.admin.support.schemas import (
    GrantState,
    PersonRef,
    SupportGrant,
    SupportGrantCreate,
    SupportGrantExtend,
    SupportGrantPage,
    SupportPerson,
    SupportStaff,
)

TEAM_LABEL_VARIABLE = "CELLSCRIBE_SUPPORT_TEAM_LABEL"
FALLBACK_TEAM_LABEL = "CellScribe support"
FORMER_MEMBER = "Former member"
WINDOW_DETAILS = {
    "support-grant-window": "would end access more than 7 days from now",
    "support-grant-shorter": "That ends before the current end. Choose a longer time.",
}
CHANGED = "This item changed since you opened it."


def team_label() -> str:
    return os.environ.get(TEAM_LABEL_VARIABLE) or FALLBACK_TEAM_LABEL


def state_of(row: GrantRow, now: datetime) -> GrantState:
    if row.revoked_at is not None:
        return "ended"
    return "expired" if row.ends_at <= now else "active"


def person(names: dict[UUID, str], user_id: UUID | None, fallback: str) -> PersonRef | None:
    if user_id is None:
        return None
    return PersonRef(id=user_id, name=names.get(user_id) or fallback or FORMER_MEMBER)


def grant_view(row: GrantRow, names: dict[UUID, str], now: datetime) -> SupportGrant:
    state = state_of(row, now)
    granted_by = person(names, row.granted_by, row.granted_by_name)
    if granted_by is None:
        raise ValueError("a grant always has a granter")
    return SupportGrant(
        id=row.id,
        grantee=SupportPerson(id=row.grantee_id, display_name=row.grantee_name, team_label=team_label()),
        granted_by=granted_by,
        reason=row.reason,
        starts_at=row.starts_at,
        ends_at=row.ends_at,
        state=state,
        revoked_at=row.revoked_at,
        revoked_by=person(names, row.revoked_by, ""),
        last_used_at=row.last_used_at,
        version=row.version,
        allowed_actions=["extend", "end"] if state == "active" else [],
        withheld_actions=[],
    )


async def list_staff(context: WorkspaceContext) -> SupportStaff:
    async with context.transaction() as session:
        people = await repository.support_people(session)
    label = team_label()
    shown = [SupportPerson(id=user, display_name=name or label, team_label=label) for user, name in people]
    return SupportStaff(mode="available" if shown else "none_set_up", people=shown)


def after_cursor(rows: list[GrantRow], cursor: str | None) -> list[GrantRow]:
    if cursor is None:
        return rows
    try:
        marker = UUID(cursor)
    except ValueError as error:
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")]
        ) from error
    ids = [row.id for row in rows]
    return rows[ids.index(marker) + 1 :] if marker in ids else rows


async def list_grants(
    context: WorkspaceContext, state: Literal["active", "past"], limit: int, cursor: str | None
) -> SupportGrantPage:
    now = datetime.now(UTC)
    async with context.transaction() as session:
        rows = await repository.read_grants(session)
        names = await repository.member_names(session)
    wanted = [row for row in rows if (state_of(row, now) == "active") == (state == "active")]
    page = after_cursor(wanted, cursor)
    shown = page[:limit]
    more = len(page) > limit
    return SupportGrantPage(
        data=[grant_view(row, names, now) for row in shown],
        next_cursor=str(shown[-1].id) if more else None,
        withheld_actions=[],
    )


async def one_grant(session: AsyncSession, grant_id: UUID) -> tuple[GrantRow, dict[UUID, str]]:
    rows = await repository.read_grants(session)
    found = next((row for row in rows if row.id == grant_id), None)
    if found is None:
        raise ProblemError(NOT_FOUND)
    return found, await repository.member_names(session)


async def answer_for(session: AsyncSession, grant_id: UUID, status: int) -> Answer:
    row, names = await one_grant(session, grant_id)
    view = grant_view(row, names, datetime.now(UTC))
    return Answer(status, view, {"ETag": etag(view.version)})


async def create_grant(session: AsyncSession, body: SupportGrantCreate) -> Answer:
    if body.grantee_id not in {user for user, _ in await repository.support_people(session)}:
        error = FieldError(pointer="/grantee_id", detail="is not a support person")
        raise ProblemError(VALIDATION, errors=[error])
    created = await repository.give(session, body.grantee_id, body.duration_hours, body.reason.strip())
    return await answer_for(session, created, 201)


def check_version(row: GrantRow, expected: IfMatch) -> None:
    if not expected.matches(row.version):
        raise ProblemError(CONTENT_CHANGED, CHANGED)


async def extend_grant(
    session: AsyncSession, grant_id: UUID, body: SupportGrantExtend, expected: IfMatch
) -> Answer:
    row, _ = await one_grant(session, grant_id)
    check_version(row, expected)
    try:
        version = await repository.extend(session, grant_id, body.duration_hours, row.version)
    except DBAPIError as error:
        cause = database_cause(error)
        detail = None if cause is None else WINDOW_DETAILS.get(cause.diag.message_primary or "")
        if detail is None:
            raise
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/duration_hours", detail=detail)]
        ) from error
    if version is None:
        raise ProblemError(CONTENT_CHANGED, CHANGED)
    return await answer_for(session, grant_id, 200)


async def end_grant(session: AsyncSession, grant_id: UUID, expected: IfMatch) -> Answer:
    row, _ = await one_grant(session, grant_id)
    check_version(row, expected)
    if await repository.end(session, grant_id, row.version) is None:
        raise ProblemError(CONTENT_CHANGED, CHANGED)
    return await answer_for(session, grant_id, 200)


# Support grant rules: states and actions from the rows, the support directory, and the three guarded writes.
