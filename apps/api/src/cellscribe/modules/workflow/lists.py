from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import flag_is_on
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.roles import Role
from cellscribe.core.zones import day_start, local_day, zone_on
from cellscribe.modules.workflow import cursors, repository, subjects
from cellscribe.modules.workflow.reasons import RULES
from cellscribe.modules.workflow.repository import ApprovalRow, Window
from cellscribe.modules.workflow.rules import People, Standing, load_people, standing
from cellscribe.modules.workflow.schemas import Approval, ApprovalPage, ApprovalsSummary, TypeCount
from cellscribe.modules.workflow.subjects import SubjectInfo
from cellscribe.modules.workflow.views import approver_label, compose, describe_rows

View = Literal["waiting_for_you", "waiting_for_others", "decided_today"]


@dataclass(frozen=True)
class Waiting:
    row: ApprovalRow
    info: SubjectInfo
    now: Standing


def enabled(context: WorkspaceContext, subject_type: str) -> bool:
    rule = RULES.get(subject_type)
    if rule is None or subjects.decision_kind(subject_type) is None:
        return False
    return rule.flag is None or flag_is_on(rule.flag, context.overrides)


def scope_owner(context: WorkspaceContext) -> UUID | None:
    return context.user_id if context.role is Role.CARE_AGENT else None


def in_scope(context: WorkspaceContext, row: ApprovalRow) -> bool:
    owner = scope_owner(context)
    return owner is None or (row.subject_type == "complaint_reply" and row.requested_by == owner)


async def waiting_items(
    session: AsyncSession, context: WorkspaceContext, subject_type: str | None, people: People
) -> list[Waiting]:
    rows = [
        each
        for each in await repository.pending(session, subject_type, scope_owner(context))
        if enabled(context, each.subject_type)
    ]
    infos = await describe_rows(session, rows)
    held = context.capabilities
    return [
        Waiting(
            row, infos[row.subject_id], standing(row, infos[row.subject_id], people, context.user_id, held)
        )
        for row in rows
        if row.subject_id in infos
    ]


async def todays_start(session: AsyncSession) -> datetime:
    moment = datetime.now(UTC)
    zone = await zone_on(session, moment.date())
    return day_start(local_day(moment, zone), zone)


async def decided_today(
    session: AsyncSession, context: WorkspaceContext, subject_type: str | None
) -> list[ApprovalRow]:
    since = await todays_start(session)
    rows = await repository.decided(session, since, subject_type, None, Window(1000, scope_owner(context)))
    return [each for each in rows if enabled(context, each.subject_type)]


def page_after(items: list[Waiting], after: tuple[datetime, UUID] | None) -> list[Waiting]:
    if after is None:
        return items
    return [each for each in items if (each.row.requested_at, each.row.id) > after]


@dataclass(frozen=True)
class PageQuery:
    view: View
    subject_type: str | None
    limit: int
    cursor: str | None


@dataclass(frozen=True)
class Directory:
    people: People
    names: dict[UUID, str]

    def label(self, subject_type: str) -> str:
        return approver_label(subject_type, self.people, self.names)


async def list_approvals(session: AsyncSession, context: WorkspaceContext, query: PageQuery) -> ApprovalPage:
    after = cursors.decode(query.cursor)
    book = Directory(await load_people(session), await repository.names(session))
    if query.view == "decided_today":
        data, more = await decided_page(session, context, query, after, book)
    else:
        found = await waiting_items(session, context, query.subject_type, book.people)
        mine = [each for each in found if each.now.allowed]
        wanted = mine if query.view == "waiting_for_you" else [e for e in found if not e.now.allowed]
        chosen = page_after(wanted, after)
        more = len(chosen) > query.limit
        data = [
            compose(e.row, e.info, e.now, book.label(e.row.subject_type), book.names)
            for e in chosen[: query.limit]
        ]
    last = data[-1] if (more and data) else None
    key = None if last is None else cursors.encode(sort_time(query.view, last), last.id)
    return ApprovalPage(data=data, next_cursor=key, checked_at=datetime.now(UTC))


def sort_time(view: View, last: Approval) -> datetime:
    return last.decided_at if (view == "decided_today" and last.decided_at) else last.requested_at


async def decided_page(
    session: AsyncSession,
    context: WorkspaceContext,
    query: PageQuery,
    after: tuple[datetime, UUID] | None,
    book: Directory,
) -> tuple[list[Approval], bool]:
    since = await todays_start(session)
    rows = await repository.decided(
        session, since, query.subject_type, after, Window(query.limit + 1, scope_owner(context))
    )
    rows = [each for each in rows if enabled(context, each.subject_type)]
    infos = await describe_rows(session, rows[: query.limit])
    data = [
        compose(each, infos[each.subject_id], Standing([], []), book.label(each.subject_type), book.names)
        for each in rows[: query.limit]
        if each.subject_id in infos
    ]
    return data, len(rows) > query.limit


async def summary(session: AsyncSession, context: WorkspaceContext) -> ApprovalsSummary:
    people = await load_people(session)
    found = await waiting_items(session, context, None, people)
    mine = [each for each in found if each.now.allowed]
    counts: dict[str, int] = {}
    for each in mine:
        counts[each.row.subject_type] = counts.get(each.row.subject_type, 0) + 1
    kinds = [name for name in RULES if enabled(context, name)]
    done = await decided_today(session, context, None)
    return ApprovalsSummary(
        waiting_for_you=len(mine),
        waiting_for_others=len(found) - len(mine),
        decided_today=len(done),
        by_type=[TypeCount.model_validate({"subject_type": k, "count": counts.get(k, 0)}) for k in kinds],
        checked_at=datetime.now(UTC),
    )


async def count_for_you(session: AsyncSession, context: WorkspaceContext) -> int:
    people = await load_people(session)
    return len([each for each in await waiting_items(session, context, None, people) if each.now.allowed])


# The approvals reads: a tab's page (oldest first while waiting, newest first once decided), the counts.
