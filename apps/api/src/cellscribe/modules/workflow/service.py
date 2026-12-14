from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.jobs.decisions import set_comment_reader
from cellscribe.modules.workflow import repository
from cellscribe.modules.workflow.lists import count_for_you, waiting_items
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


async def waiting_for_you(session: AsyncSession, context: WorkspaceContext) -> int:
    return await count_for_you(session, context)


async def waiting_for_others(session: AsyncSession, context: WorkspaceContext) -> int:
    found = await waiting_items(session, context, None, await load_people(session))
    return len([each for each in found if not each.now.allowed])


__all__ = [
    "Approval",
    "NumberCheck",
    "SubjectInfo",
    "SubjectPort",
    "Verdict",
    "approval_of_subject",
    "next_care_agent",
    "read_comment",
    "register_subject",
    "request_approval",
    "waiting_for_others",
    "waiting_for_you",
]


# Workflow's published surface: ask for an approval, register a subject, read a comment and the compositions.
