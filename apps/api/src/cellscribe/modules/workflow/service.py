from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.jobs.decisions import set_comment_reader
from cellscribe.modules.workflow import repository
from cellscribe.modules.workflow.audience import Waiting, waiting_for
from cellscribe.modules.workflow.change_store import (
    ChangeRow,
    NewChange,
    VerificationRow,
    change_row,
    latest_verification,
)
from cellscribe.modules.workflow.change_store import counts as change_counts
from cellscribe.modules.workflow.change_store import get as get_change
from cellscribe.modules.workflow.change_store import insert as insert_change
from cellscribe.modules.workflow.change_store import page as change_page
from cellscribe.modules.workflow.issue_state_store import (
    IssueStateRow,
    issue_states,
    lock_issue_state,
    save_issue_state,
)
from cellscribe.modules.workflow.lists import count_for_you, waiting_items
from cellscribe.modules.workflow.manager_reads import (
    Decided,
    PendingItem,
    TriageRow,
    decided_since,
    member_names,
    pending_items,
    triage_rows,
)
from cellscribe.modules.workflow.requests import next_care_agent, request_approval
from cellscribe.modules.workflow.rules import load_people, standing
from cellscribe.modules.workflow.schemas import Approval
from cellscribe.modules.workflow.subjects import (
    NumberCheck,
    SubjectInfo,
    SubjectPort,
    Verdict,
    port_of,
    register_subject,
)
from cellscribe.modules.workflow.verification_store import NewVerification, Running
from cellscribe.modules.workflow.verification_store import accept as accept_verification
from cellscribe.modules.workflow.verification_store import get as get_verification
from cellscribe.modules.workflow.verification_store import history as verification_history
from cellscribe.modules.workflow.verification_store import insert as insert_verification
from cellscribe.modules.workflow.verification_store import running as running_verifications
from cellscribe.modules.workflow.verification_store import target_of as change_target
from cellscribe.modules.workflow.views import approver_label, compose

set_comment_reader(repository.comment_of)


async def read_comment(session: AsyncSession, approval_id: UUID) -> str | None:
    return await repository.comment_of(session, approval_id)


async def approval_of_subject(
    session: AsyncSession, context: WorkspaceContext, subject_type: str, subject_id: UUID
) -> Approval | None:
    row = await repository.latest_of(session, subject_type, subject_id)
    port = None if row is None else port_of(subject_type)
    info = (
        None if port is None or row is None else (await port.describe(session, [subject_id])).get(subject_id)
    )
    if row is None or info is None:
        return None
    people, names = await load_people(session), await repository.names(session)
    now = standing(row, info, people, context.user_id, context.capabilities)
    return compose(row, info, now, approver_label(subject_type, people, names), names)


async def subject_of_approval(session: AsyncSession, approval_id: UUID) -> tuple[str, UUID] | None:
    row = await repository.get(session, approval_id)
    return None if row is None else (row.subject_type, row.subject_id)


async def waiting_for_you(session: AsyncSession, context: WorkspaceContext) -> int:
    return await count_for_you(session, context)


async def waiting_for_others(session: AsyncSession, context: WorkspaceContext) -> int:
    found = await waiting_items(session, context, None, await load_people(session))
    return len([each for each in found if not each.now.allowed])


__all__ = [
    "Approval",
    "ChangeRow",
    "Decided",
    "IssueStateRow",
    "NewChange",
    "NewVerification",
    "NumberCheck",
    "PendingItem",
    "Running",
    "SubjectInfo",
    "SubjectPort",
    "TriageRow",
    "Verdict",
    "VerificationRow",
    "Waiting",
    "accept_verification",
    "approval_of_subject",
    "change_counts",
    "change_page",
    "change_row",
    "change_target",
    "decided_since",
    "get_change",
    "get_verification",
    "insert_change",
    "insert_verification",
    "issue_states",
    "latest_verification",
    "lock_issue_state",
    "member_names",
    "next_care_agent",
    "pending_items",
    "read_comment",
    "register_subject",
    "request_approval",
    "running_verifications",
    "save_issue_state",
    "subject_of_approval",
    "triage_rows",
    "verification_history",
    "waiting_for",
    "waiting_for_others",
    "waiting_for_you",
]


# Workflow's published surface: ask for an approval, register a subject, read a comment and the compositions.
