from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.ai import service as ai
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.analysis.service import RunIssue
from cellscribe.modules.manager.workload_rows import OpenIssueFact
from cellscribe.modules.workflow import service as workflow


@dataclass(frozen=True)
class OpenIssue:
    issue: RunIssue
    owner_id: UUID | None
    state: str
    version: int
    fact: OpenIssueFact


async def open_issues(session: AsyncSession) -> list[OpenIssue]:
    run = await analysis.run_issues_of_latest_day(session)
    ids = [each.id for each in run]
    triage = await workflow.triage_rows(session, ids)
    noted = await ai.issues_with_waiting_note(session, ids)
    found: list[OpenIssue] = []
    for issue in run:
        row = triage.get(issue.id)
        if row is not None and not row.is_open:
            continue
        holder = None if row is None else row.holder
        since = row.updated_at if row is not None and holder is not None else issue.raised_at
        fact = OpenIssueFact(holder, since, issue.id in noted)
        found.append(
            OpenIssue(
                issue, holder, "new" if row is None else row.state, 1 if row is None else row.version, fact
            )
        )
    return found


# The open issues of the latest analysed day with who holds each, since when, and whether a note waits.
