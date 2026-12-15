from collections.abc import Mapping
from typing import cast
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.jobs.registry import JobSubject, PayloadIds, TargetKind
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.intake import repository
from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import MEDIA_TYPES, detect
from cellscribe.modules.intake.duplicates import DuplicateRecord, record_duplicate
from cellscribe.modules.intake.for_agent import AgentAttachment, AgentMessage, read_attachments, read_message
from cellscribe.modules.intake.load_reads import (
    FileExpectation,
    LoadOrigin,
    LoadSpan,
    file_expectations,
    load_origin,
    loads_for_days,
)
from cellscribe.modules.intake.loads import (
    FileOutcome,
    LoadStart,
    Settled,
    audit_file_settled,
    begin_load,
    must_wait,
    other_loads_checking,
    set_file_job,
    settle_file,
)
from cellscribe.modules.intake.mailed_loads import MailedLoads, start_mailed_loads
from cellscribe.modules.intake.names import clean_file_name
from cellscribe.modules.intake.people import PersonRef, member_names, person_of
from cellscribe.modules.intake.repository import FileRow, file_by_id
from cellscribe.modules.intake.schemas import (
    FILE_STEPS,
    FailureCode,
    FileDays,
    FileFailure,
    FileState,
    FileStatus,
    FileStep,
)
from cellscribe.modules.intake.sources.repository import FreshnessFacts, freshness, record_last_test
from cellscribe.modules.intake.sources.schemas import Source
from cellscribe.modules.intake.sources.service import one_source
from cellscribe.modules.intake.texts import failure_text
from cellscribe.modules.intake.upload.problems import UploadProblemError, upload_problem_response, wrong_type
from cellscribe.modules.intake.upload.receive import Received, received_upload

OPEN_STATES = frozenset({"received", "checking", "loading"})
FAILED_STATES = frozenset({"failed", "infected"})


async def file_progress(session: AsyncSession, file_id: UUID) -> None:
    await append_event(session, OutboxEvent(EventType.JOB_PROGRESS, "file", str(file_id)))


def _reason(row: FileRow) -> FileFailure | None:
    if row.state not in FAILED_STATES or row.failure_code is None:
        return None
    code = cast(FailureCode, row.failure_code)
    rows = row.rows_rejected if code == "rows_rejected" else None
    trace = row.failure_trace if code in ("attempts_exhausted", "malware_found") else None
    return FileFailure(code=code, text=failure_text(code, rows, trace), rows_rejected=rows, trace_id=trace)


def _days(row: FileRow) -> FileDays | None:
    if row.first_day is None or row.last_day is None:
        return None
    return FileDays(first=row.first_day, last=row.last_day)


def file_status(row: FileRow, step: str | None) -> FileStatus:
    shown = cast(FileStep, step) if row.state in OPEN_STATES and step in FILE_STEPS else None
    return FileStatus(
        id=row.id,
        name=row.name,
        size_bytes=row.size_bytes,
        sha256=bytes(row.sha256).hex(),
        received_at=row.received_at,
        state=cast(FileState, row.state),
        step=shown,
        load_id=row.load_id,
        health_score=row.health_score if row.state == "loaded" else None,
        days=_days(row),
        reason=_reason(row),
        replaces_load_id=row.replaces_load_id,
    )


async def get_file(context: WorkspaceContext, file_id: UUID) -> FileStatus:
    async with context.transaction() as session:
        row = await repository.file_by_id(session, file_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        step = await repository.job_step(session, row.job_id) if row.job_id is not None else None
    return file_status(row, step)


async def file_subjects(session: AsyncSession, payloads: PayloadIds) -> Mapping[int, JobSubject]:
    wanted = {job: ids["file_id"] for job, ids in payloads.items() if "file_id" in ids}
    names = await repository.file_names(session, sorted(set(wanted.values())))
    found: dict[int, JobSubject] = {}
    for job, file_id in wanted.items():
        if file_id not in names:
            continue
        name, load_id = names[file_id]
        target: TargetKind | None = "load" if load_id is not None else None
        found[job] = JobSubject(file_name=name, load_id=load_id, target_kind=target, target_id=load_id)
    return found


__all__ = [
    "MEDIA_TYPES",
    "AgentAttachment",
    "AgentMessage",
    "DuplicateRecord",
    "FileExpectation",
    "FileOutcome",
    "FileRefusedError",
    "FreshnessFacts",
    "LoadOrigin",
    "LoadSpan",
    "LoadStart",
    "MailedLoads",
    "PersonRef",
    "Received",
    "Settled",
    "Source",
    "UploadProblemError",
    "audit_file_settled",
    "begin_load",
    "clean_file_name",
    "detect",
    "file_by_id",
    "file_expectations",
    "file_progress",
    "file_status",
    "file_subjects",
    "freshness",
    "load_origin",
    "loads_for_days",
    "member_names",
    "must_wait",
    "one_source",
    "other_loads_checking",
    "person_of",
    "read_attachments",
    "read_message",
    "received_upload",
    "record_duplicate",
    "record_last_test",
    "set_file_job",
    "settle_file",
    "start_mailed_loads",
    "upload_problem_response",
    "wrong_type",
]


# Intake's rules for reads: a file's status with its step, failure and load, and the job list's file subjects.
