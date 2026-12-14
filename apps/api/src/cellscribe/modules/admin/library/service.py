from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, require_match
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.admin.library import repository
from cellscribe.modules.admin.library.people import member_names, person_of
from cellscribe.modules.admin.library.problems import ACTION_TITLE_TAKEN
from cellscribe.modules.admin.library.repository import ActionRow, NewVersion
from cellscribe.modules.admin.library.schemas import (
    Hint,
    LibraryAction,
    LibraryActionCreate,
    LibraryActionList,
    LibraryActionUpdate,
)
from cellscribe.modules.admin.settings.withheld import WithheldAction, missing_capability
from cellscribe.modules.analysis import service as analysis

LIST_LIMIT = 500
TAKEN_DETAIL = "This cause already has an action with this title."


def _manage(context: WorkspaceContext) -> bool:
    return Capability.LIBRARY_ACTIONS_MANAGE in context.capabilities


def _withheld(context: WorkspaceContext, action: str) -> list[WithheldAction]:
    if _manage(context):
        return []
    return [missing_capability(action, Capability.LIBRARY_ACTIONS_MANAGE, "change the action library")]


def view(row: ActionRow, names: dict[UUID, str], context: WorkspaceContext) -> LibraryAction:
    edited = row.version > 1
    offered = row.retired_at is None and _manage(context)
    withheld = _withheld(context, "edit") if row.retired_at is None else []
    return LibraryAction(
        id=row.id,
        cause_code=row.cause_code,
        title=row.title,
        owner=row.owner,
        reference=row.reference,
        hints=[Hint.model_validate(each) for each in row.hints],
        written_by=person_of(names, row.first_by),
        created_at=row.first_at,
        updated_by=person_of(names, row.written_by) if edited else None,
        updated_at=row.written_at if edited else None,
        retired_at=row.retired_at,
        retired_by=person_of(names, row.retired_by) if row.retired_by is not None else None,
        version=row.version,
        allowed_actions=["edit", "retire"] if offered else [],
        withheld_actions=withheld,
    )


async def list_actions(context: WorkspaceContext, retired: bool) -> LibraryActionList:
    async with context.transaction() as session:
        rows = await repository.list_actions(session, retired, LIST_LIMIT + 1)
        names = await member_names(session)
    shown = rows[:LIST_LIMIT]
    return LibraryActionList(
        data=[view(each, names, context) for each in shown],
        truncated=len(rows) > LIST_LIMIT,
        withheld_actions=_withheld(context, "add"),
    )


def _field(pointer: str, detail: str) -> ProblemError:
    return ProblemError(VALIDATION, detail, [FieldError(pointer=pointer, detail=detail)])


def _check_hints(hints: list[Hint]) -> None:
    seen: set[str] = set()
    for index, hint in enumerate(hints):
        if hint.parameter in seen:
            raise _field(f"/hints/{index}/parameter", "Give each parameter once.")
        seen.add(hint.parameter)


async def check_cause(context: WorkspaceContext, cause: str) -> None:
    if cause not in await analysis.cause_codes(context):
        raise _field("/cause_code", "This cause is not on the cause list.")


async def _write(session: AsyncSession, new: NewVersion) -> None:
    try:
        async with session.begin_nested():
            await repository.insert_version(session, new)
    except IntegrityError as error:
        raise ProblemError(
            ACTION_TITLE_TAKEN, TAKEN_DETAIL, [FieldError(pointer="/title", detail=TAKEN_DETAIL)]
        ) from error


async def _refuse_taken(session: AsyncSession, action_id: UUID, cause: str, title: str) -> None:
    if await repository.title_taken(session, action_id, cause, title):
        raise ProblemError(
            ACTION_TITLE_TAKEN, TAKEN_DETAIL, [FieldError(pointer="/title", detail=TAKEN_DETAIL)]
        )


async def add_action(session: AsyncSession, context: WorkspaceContext, body: LibraryActionCreate) -> Answer:
    _check_hints(body.hints)
    action_id = uuid7()
    await _refuse_taken(session, action_id, body.cause_code, body.title)
    hints = [each.model_dump() for each in body.hints]
    new = NewVersion(
        action_id, 1, body.cause_code, body.title, body.owner, body.reference, hints, context.user_id
    )
    await _write(session, new)
    await repository.audit(session, "library_action.added", action_id, {"cause_code": body.cause_code})
    return await _answer(session, context, action_id, 201)


async def _answer(session: AsyncSession, context: WorkspaceContext, action_id: UUID, status: int) -> Answer:
    row = await repository.current(session, action_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    names = await member_names(session)
    return Answer(status, view(row, names, context), {"ETag": etag(row.version)})


async def _held(session: AsyncSession, action_id: UUID, expected: IfMatch) -> ActionRow:
    row = await repository.current(session, action_id)
    if row is None or row.retired_at is not None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, row.version)
    return row


def _merged(row: ActionRow, body: LibraryActionUpdate, user: UUID) -> NewVersion:
    sent = body.model_dump(exclude_unset=True)
    hints = [each.model_dump() for each in body.hints] if body.hints is not None else row.hints
    return NewVersion(
        row.id,
        row.version + 1,
        sent.get("cause_code") or row.cause_code,
        sent.get("title") or row.title,
        sent.get("owner") or row.owner,
        sent.get("reference", row.reference),
        hints,
        user,
    )


async def update_action(
    session: AsyncSession,
    context: WorkspaceContext,
    action_id: UUID,
    body: LibraryActionUpdate,
    expected: IfMatch,
) -> Answer:
    row = await _held(session, action_id, expected)
    new = _merged(row, body, context.user_id)
    _check_hints([Hint.model_validate(each) for each in new.hints])
    await _refuse_taken(session, action_id, new.cause_code, new.title)
    await repository.supersede(session, action_id, row.version)
    await _write(session, new)
    detail = {"old_version": row.version, "new_version": new.version, "fields": sorted(body.model_fields_set)}
    await repository.audit(session, "library_action.updated", action_id, detail)
    return await _answer(session, context, action_id, 200)


async def retire_action(
    session: AsyncSession, context: WorkspaceContext, action_id: UUID, expected: IfMatch
) -> Answer:
    row = await _held(session, action_id, expected)
    await repository.supersede(session, action_id, row.version)
    new = NewVersion(
        row.id,
        row.version + 1,
        row.cause_code,
        row.title,
        row.owner,
        row.reference,
        row.hints,
        context.user_id,
        datetime.now(UTC),
        context.user_id,
    )
    await _write(session, new)
    await repository.audit(session, "library_action.retired", action_id, {"version": new.version})
    return await _answer(session, context, action_id, 200)


# J13's rules: causes checked against the catalogue, titles unique per cause, every edit a new version.
