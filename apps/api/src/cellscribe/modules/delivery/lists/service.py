from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, require_match
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import FORBIDDEN, NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.delivery import repository as delivery
from cellscribe.modules.delivery.lists import changes, repository, views
from cellscribe.modules.delivery.lists.repository import NewChange
from cellscribe.modules.delivery.lists.schemas import (
    Change,
    ChangeCreate,
    ListCreate,
    ListDetail,
    ListPage,
    Member,
    MemberPage,
)
from cellscribe.modules.delivery.problems import LIST_CHANGE_WAITING, LIST_NAME_TAKEN
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.shared import names, next_cursor, page_bounds, withheld_for
from cellscribe.modules.workflow import service as workflow
from cellscribe.modules.workflow.problems import ALREADY_DECIDED

NAME_TAKEN = "A list with that name already exists."


def _taken(pointer: str) -> ProblemError:
    return ProblemError(LIST_NAME_TAKEN, NAME_TAKEN, [FieldError(pointer=pointer, detail=NAME_TAKEN)])


async def _ask(session: AsyncSession, context: WorkspaceContext, change_id: UUID, digest: str) -> None:
    approval_id, _ = await workflow.request_approval(
        session, changes.SUBJECT, change_id, digest, context.user_id
    )
    detail = {"subject_type": changes.SUBJECT, "subject_id": str(change_id)}
    await delivery.audit(session, "approval.requested", f"approval:{approval_id}", detail)
    await delivery.enqueue(
        session, "notify", {"approval_id": str(approval_id)}, f"notify:approval:{approval_id}"
    )


async def _write_change(
    session: AsyncSession, context: WorkspaceContext, list_id: UUID, base: int, body: dict[str, Any]
) -> UUID:
    change_id = uuid7()
    digest = changes.digest(list_id, base, body)
    await repository.insert_change(session, NewChange(change_id, list_id, base, body, digest))
    await _ask(session, context, change_id, digest)
    return change_id


async def create_list(session: AsyncSession, context: WorkspaceContext, body: ListCreate) -> Answer:
    if body.audience != "internal":
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/audience", detail="External lists come later")]
        )
    name = body.name.strip()
    if name != body.name:
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/name", detail="has spaces at its edges")])
    if await repository.name_taken(session, name, None):
        raise _taken("/name")
    changes.refuse(await changes.check_adds(session, body.members, "/members"))
    list_id = uuid7()
    await repository.insert_list(session, list_id, name, body.audience)
    change = changes.body_of(None, body.members, [])
    await _write_change(session, context, list_id, 1, change)
    await delivery.audit(
        session, "recipient_list.created", f"delivery.recipient_list:{list_id}", {"adds": len(body.members)}
    )
    found = await views.list_detail(session, context, list_id)
    if found is None:
        raise ProblemError(NOT_FOUND)
    return Answer(201, found, {"ETag": etag(found.version)})


async def propose_change(
    session: AsyncSession, context: WorkspaceContext, list_id: UUID, expected: IfMatch, body: ChangeCreate
) -> Answer:
    current = await repository.lock_list(session, list_id)
    if current is None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, current["version"])
    if await repository.pending_change(session, list_id) is not None:
        raise ProblemError(LIST_CHANGE_WAITING, "A change to this list is already waiting for approval.")
    changes.refuse(await changes.check_change(session, current, body))
    rename = None
    if body.rename is not None and body.rename.strip() != current["name"]:
        if await repository.name_taken(session, body.rename.strip(), list_id):
            raise _taken("/rename")
        rename = {"from": current["name"], "to": body.rename.strip()}
    change = changes.body_of(rename, body.adds, body.removes)
    change_id = await _write_change(session, context, list_id, current["version"], change)
    summary = {"adds": len(body.adds), "removes": len(body.removes), "rename": rename is not None}
    await delivery.audit(
        session, "recipient_list.change_proposed", f"delivery.recipient_list:{list_id}", summary
    )
    return Answer(201, await _change(session, context, change_id))


async def _change(session: AsyncSession, context: WorkspaceContext, change_id: UUID) -> Change:
    found = await repository.get_change(session, change_id)
    if found is None:
        raise ProblemError(NOT_FOUND)
    return await views.change_view(session, context, found, await names(session))


async def read_change(session: AsyncSession, context: WorkspaceContext, change_id: UUID) -> Change:
    return await _change(session, context, change_id)


async def withdraw(session: AsyncSession, context: WorkspaceContext, change_id: UUID) -> Answer:
    found = await repository.get_change(session, change_id, lock=True)
    if found is None:
        raise ProblemError(NOT_FOUND)
    if found["proposed_by"] != context.user_id:
        raise ProblemError(FORBIDDEN)
    if found["state"] != "pending" or not await repository.close_change(session, change_id, "withdrawn"):
        raise ProblemError(ALREADY_DECIDED)
    await delivery.audit(
        session, "recipient_list.change_withdrawn", f"delivery.recipient_list:{found['list_id']}", {}
    )
    return Answer(200, await _change(session, context, change_id))


async def read_list(session: AsyncSession, context: WorkspaceContext, list_id: UUID) -> ListDetail:
    found = await views.list_detail(session, context, list_id)
    if found is None:
        raise ProblemError(NOT_FOUND)
    return found


async def read_page(
    session: AsyncSession, context: WorkspaceContext, purpose: str | None, paging: tuple[str | None, int]
) -> ListPage:
    offset, limit = page_bounds(*paging)
    rows = await repository.list_page(session, purpose, offset, limit)
    known = await names(session)
    shown = [await views.list_row(session, context, each, known) for each in rows[: paging[1]]]
    withheld = (
        []
        if Capability.RECIPIENT_LISTS_MANAGE in context.capabilities
        else [withheld_for("create", Capability.RECIPIENT_LISTS_MANAGE)]
    )
    return ListPage(
        data=shown,
        next_cursor=next_cursor(offset, paging[1], len(rows)),
        total=await repository.list_total(session, purpose),
        withheld_actions=withheld,
    )


async def read_members(session: AsyncSession, list_id: UUID, paging: tuple[str | None, int]) -> MemberPage:
    if await repository.get_list(session, list_id) is None:
        raise ProblemError(NOT_FOUND)
    offset, limit = page_bounds(*paging)
    rows = await repository.member_page(session, list_id, offset, limit)
    off = {
        str(each["email"]).lower()
        for each in await outbound.members(session)
        if not await outbound.email_enabled(session, each["user_id"], "report_sent")
    }
    shown = [
        Member(address=r["address"], name=r["name"], added_at=r["added_at"], opted_out=r["address"] in off)
        for r in rows[: paging[1]]
    ]
    return MemberPage(data=shown, next_cursor=next_cursor(offset, paging[1], len(rows)))


# Recipient lists' rules: create, propose, withdraw and read; every change waits for another admin's approval.
