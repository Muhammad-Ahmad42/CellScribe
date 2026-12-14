from collections.abc import Collection, Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, require_match
from cellscribe.core.problems import CONTENT_CHANGED, NOT_FOUND, VALIDATION, FieldError, Problem, ProblemError
from cellscribe.modules.analysis.v1 import triage_rules as rules
from cellscribe.modules.analysis.v1 import triage_store as store
from cellscribe.modules.analysis.v1.shared import PersonRef
from cellscribe.modules.analysis.v1.triage_schemas import (
    AssigneeList,
    IssueTriage,
    IssueTriageBatch,
    IssueTriageResult,
    IssueTriageResults,
    IssueTriageUpdate,
)
from cellscribe.modules.intake.service import member_names, person_of

LIST_LIMIT = 200


def can_triage(context: WorkspaceContext) -> bool:
    return Capability.ISSUES_TRIAGE in context.capabilities


async def _assignable(session: AsyncSession) -> list[UUID]:
    wanted = rules.assignable_roles()
    return [user for user, role in (await store.roles_of(session)).items() if role in wanted]


async def list_assignees(session: AsyncSession) -> AssigneeList:
    names = await member_names(session)
    people = [person_of(names, user) for user in await _assignable(session)]
    people.sort(key=lambda each: (each.name.casefold(), str(each.id)))
    return AssigneeList(data=people[:LIST_LIMIT], truncated=len(people) > LIST_LIMIT)


async def people_named(session: AsyncSession, ids: Collection[UUID]) -> dict[UUID, PersonRef]:
    if not ids:
        return {}
    names = await member_names(session)
    return {each: person_of(names, each) for each in ids}


async def people_by_id(session: AsyncSession, rows: Sequence[store.StateRow]) -> dict[UUID, PersonRef]:
    return await people_named(session, {each.owner_id for each in rows if each.owner_id is not None})


async def triage_map(
    session: AsyncSession, context: WorkspaceContext, ids: Sequence[UUID]
) -> dict[UUID, IssueTriage]:
    held = await store.states_of(session, ids)
    people = await people_by_id(session, list(held.values()))
    can = can_triage(context)
    found: dict[UUID, IssueTriage] = {}
    for each in ids:
        row = held.get(each, store.NEW)
        owner = None if row.owner_id is None else people.get(row.owner_id)
        found[each] = rules.view(each, row, owner, can=can)
    return found


async def update_one(
    session: AsyncSession,
    issue_id: UUID,
    change: IssueTriageUpdate,
    expected: IfMatch | None,
) -> IssueTriage:
    info = await store.issue_info(session, issue_id)
    if info is None:
        raise ProblemError(NOT_FOUND)
    if info.superseded:
        raise ProblemError(rules.ISSUE_SUPERSEDED)
    rules.check_change(change, await _assignable(session))
    old = await store.locked_state(session, issue_id)
    if expected is not None:
        require_match(expected, old.version)
    new = store.StateRow(change.state, change.assignee_id, change.dismiss_reason, old.version)
    saved = await store.save(session, issue_id, new, old.version)
    if saved is None:
        raise ProblemError(CONTENT_CHANGED)
    final = store.StateRow(new.state, new.owner_id, new.reason, saved)
    await store.audit(session, issue_id, old, final)
    people = await people_by_id(session, [final])
    return rules.view(issue_id, final, people.get(final.owner_id) if final.owner_id else None, can=True)


def _failure(error: ProblemError, trace_id: str) -> Problem:
    kind = error.kind
    return Problem(
        type=kind.uri, title=kind.title, status=kind.status, detail=error.detail, trace_id=trace_id
    )


async def _one(
    session: AsyncSession,
    ask: tuple[UUID, UUID | None, IfMatch | None],
    change: IssueTriageUpdate,
    trace_id: str,
) -> IssueTriageResult:
    issue_id, episode_id, expected = ask
    try:
        async with session.begin_nested():
            done = await update_one(session, issue_id, change, expected)
    except ProblemError as error:
        failed = _failure(error, trace_id)
        return IssueTriageResult(
            issue_id=issue_id, episode_id=episode_id, outcome="failed", triage=None, problem=failed
        )
    return IssueTriageResult(
        issue_id=issue_id, episode_id=episode_id, outcome="done", triage=done, problem=None
    )


async def run_batch(session: AsyncSession, body: IssueTriageBatch, trace_id: str) -> IssueTriageResults:
    if not body.items and not body.episode_ids:
        selected = [FieldError(pointer="/items", detail="Select an issue or an episode")]
        raise ProblemError(VALIDATION, errors=selected)
    rules.check_change(body.change, await _assignable(session))
    known = await store.known_episodes(session, body.episode_ids)
    if known != set(body.episode_ids):
        raise ProblemError(NOT_FOUND)
    asks: list[tuple[UUID, UUID | None, IfMatch | None]] = [
        (each.issue_id, None, IfMatch(False, frozenset({each.version}))) for each in body.items
    ]
    seen = {each.issue_id for each in body.items}
    for episode, members in (await store.members_of(session, body.episode_ids)).items():
        asks += [(member, episode, None) for member in members if member not in seen]
        seen.update(members)
    results = [await _one(session, ask, body.change, trace_id) for ask in asks]
    done = sum(1 for each in results if each.outcome == "done")
    return IssueTriageResults(done=done, failed=len(results) - done, results=results)


# The triage service: the people an issue can go to, each issue's triage, one write and the bulk call.
