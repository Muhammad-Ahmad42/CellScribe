from typing import cast
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.events.progress import job_progress
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, ProblemError, ProblemType
from cellscribe.modules.intake.service import one_source
from cellscribe.modules.normalisation import source_test_repository as repository
from cellscribe.modules.normalisation.settings_common import enqueue
from cellscribe.modules.normalisation.settings_cursors import decode_cursor, encode_cursor
from cellscribe.modules.normalisation.settings_schemas import JobRef
from cellscribe.modules.normalisation.source_test_repository import NewTest, SourceTestRow
from cellscribe.modules.normalisation.source_test_schemas import (
    ReasonCode,
    RejectedRow,
    RejectName,
    RejectReason,
    SourceTest,
    SourceTestAccepted,
    SourceTestRequest,
    TestDays,
    TestReasonOut,
    TestRejectPage,
    TestState,
    TestStep,
)
from cellscribe.modules.normalisation.texts import NO_FILE, reason_text, reject_text

SOURCE_TEST = "source_test"
TEST_RUNNING = ProblemType("/problems/test-running", "A test is already running", 409)
RUNNING_DETAIL = "A test is already running for this source."


def as_source_test(row: SourceTestRow) -> SourceTest:
    reason = None
    if row.reason is not None:
        code = cast(ReasonCode, row.reason)
        reason = TestReasonOut(code=code, text=reason_text(code))
    days = None
    if row.first_day is not None and row.last_day is not None:
        days = TestDays(first=row.first_day, last=row.last_day)
    return SourceTest(
        id=row.id,
        draft=row.draft,
        state=cast(TestState, row.state),
        step=cast(TestStep | None, row.step),
        started_at=row.started_at,
        finished_at=row.finished_at,
        file_name=row.file_name or NO_FILE,
        columns_found=row.columns_found,
        columns_mapped=row.columns_mapped,
        rows_read=row.rows_read,
        rows_rejected=row.rows_rejected,
        cells=row.cells,
        days=days,
        reason=reason,
    )


def _columns(request: SourceTestRequest | None) -> list[dict[str, object]] | None:
    if request is None or request.columns is None:
        return None
    return [
        {"header": each.header.strip(), "kind": each.target.kind, "slot": each.target.slot}
        for each in request.columns
    ]


async def start_test(
    context: WorkspaceContext, asked: RequestKey, source_id: UUID, request: SourceTestRequest | None
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        source = await one_source(session, context, source_id)
        last = source.last_file
        new = NewTest(
            uuid7(),
            source_id,
            _columns(request),
            None if last is None else last.file_id,
            NO_FILE if last is None else last.name,
        )
        await repository.expire_stale(session, source_id)
        if not await repository.insert_test(session, new):
            raise ProblemError(TEST_RUNNING, RUNNING_DETAIL)
        job = await enqueue(session, SOURCE_TEST, {"test_id": str(new.id)}, f"{SOURCE_TEST}:{new.id}")
        await repository.set_job(session, new.id, job)
        await job_progress(session, job)
        row = await repository.read_test(session, new.id, source_id)
        if row is None:
            raise LookupError("the test row is missing")
        return Answer(202, SourceTestAccepted(test=as_source_test(row), job=JobRef(id=str(job))))

    return await run_once(context, asked, work)


async def get_test(context: WorkspaceContext, source_id: UUID, test_id: UUID) -> SourceTest:
    async with context.transaction() as session:
        await one_source(session, context, source_id)
        row = await repository.read_test(session, test_id, source_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    return as_source_test(row)


async def list_test_rejects(
    context: WorkspaceContext, source_id: UUID, test_id: UUID, cursor: str | None, limit: int
) -> TestRejectPage:
    after = decode_cursor(cursor, (int, int))
    async with context.transaction() as session:
        await one_source(session, context, source_id)
        row = await repository.read_test(session, test_id, source_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        position = None if after is None else (int(after[0]), int(after[1]))
        found = await repository.read_rejects(session, test_id, position, limit + 1)
    shown = found[:limit]
    more = encode_cursor(shown[-1].row_number, shown[-1].id) if len(found) > limit else None
    data = [
        RejectedRow(
            row=each.row_number,
            column=each.column_name or "Row",
            reason=RejectReason(
                code=cast(RejectName, each.reason_code), text=reject_text(each.reason_code, each.detail)
            ),
        )
        for each in shown
    ]
    return TestRejectPage(
        test_id=test_id,
        file_name=row.file_name or NO_FILE,
        total=row.rows_rejected or 0,
        data=data,
        next_cursor=more,
    )


# The source test's rules: start one (409 while another runs), read it again, and page its rejects.
