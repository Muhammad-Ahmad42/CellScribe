from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.agent.paging import Page, page_of
from cellscribe.modules.agent.reads import email_one, emails, run_view
from cellscribe.modules.agent.reads.emails import Filters
from cellscribe.modules.agent.schemas_emails import Email, EmailPage, EmailState, EmailSummary, EmailType
from cellscribe.modules.agent.schemas_runs import AgentRun

router = APIRouter(tags=["emails"])
Threads = Annotated[WorkspaceContext, Depends(require(Capability.THREADS_READ))]
Runs = Annotated[WorkspaceContext, Depends(require(Capability.AGENT_RUNS_READ))]
Day = Annotated[date | None, Query(description="The day, YYYY-MM-DD in the workspace's zone.")]
EmailId = Annotated[UUID, Path(alias="emailId", description="The inbound message's ID.")]
RunId = Annotated[UUID, Path(alias="runId", description="The agent run attempt's ID.")]


def email_filters(
    type: Annotated[EmailType | None, Query(description="One email type.")] = None,
    state: Annotated[EmailState | None, Query(description="One state.")] = None,
    day: Day = None,
) -> Filters:
    return Filters(day, type, state)


@router.get(
    "/emails/summary",
    operation_id="getEmailSummary",
    response_model=EmailSummary,
    summary="Count a day's incoming email by type and outcome",
    description="The total, the types with their rules, the outcomes and the level. Needs threads.read.",
)
async def get_email_summary(context: Threads, day: Day = None) -> EmailSummary:
    async with context.transaction() as session:
        return await emails.summary(session, day)


@router.get(
    "/emails",
    operation_id="listEmails",
    response_model=EmailPage,
    summary="List incoming emails, newest first",
    description="A row per email with its computed state, cursor-paged at 50. Needs threads.read.",
)
async def list_emails(
    context: Threads,
    filters: Annotated[Filters, Depends(email_filters)],
    page: Annotated[Page, Depends(page_of)],
) -> EmailPage:
    async with context.transaction() as session:
        return await emails.list_emails(session, filters, page.cursor, page.limit)


@router.get(
    "/emails/{emailId}",
    operation_id="getEmail",
    response_model=Email,
    summary="Read one incoming email",
    description="The masked text, files, gate checks and hold. Needs agent_runs.read.",
)
async def get_email(context: Runs, email_id: EmailId) -> Email:
    async with context.transaction() as session:
        return await email_one.get_email(session, email_id)


@router.get(
    "/agent-runs/{runId}",
    operation_id="getAgentRun",
    response_model=AgentRun,
    summary="Read one agent run",
    description="The run with its tools, draft, release, delivery and budgets. Needs agent_runs.read.",
)
async def get_agent_run(context: Runs, run_id: RunId) -> AgentRun:
    async with context.transaction() as session:
        return await run_view.run_view(session, context, run_id)


# The email and run reads: the day's summary, the list, one email and one agent run.
