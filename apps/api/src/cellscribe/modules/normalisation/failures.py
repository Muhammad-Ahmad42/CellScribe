from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.intake.service import FileOutcome, LoadStart, audit_file_settled, settle_file
from cellscribe.modules.normalisation import handover, repository
from cellscribe.modules.normalisation.check import Inspected
from cellscribe.modules.normalisation.finish import AlreadySettledError
from cellscribe.modules.normalisation.reading import StagedFile
from cellscribe.modules.normalisation.staging import ColumnMap


@dataclass(frozen=True)
class Failure:
    code: str
    inspected: Inspected | None = None
    column_map: ColumnMap | None = None
    trace: str | None = None


def failed_counts(staged: StagedFile, rejected: int, version: int) -> repository.LoadCounts:
    return repository.LoadCounts(
        rows_read=staged.rows_read,
        rows_loaded=0,
        rejected=rejected,
        expected=None,
        reported=None,
        score=None,
        parts={},
        slots=[],
        slash_zero=staged.slash_zero,
        nil=staged.nil,
        unmapped=staged.columns_unmapped,
        first=staged.first_day,
        last=staged.last_day,
        map_version=version,
    )


async def settle_failed(session: AsyncSession, start: LoadStart, failure: Failure) -> None:
    inspected = failure.inspected
    rejected = None
    if inspected is not None and inspected.staged is not None and failure.code == "rows_rejected":
        version = failure.column_map.version if failure.column_map else 0
        counts = failed_counts(inspected.staged, inspected.rows_rejected, version)
        await repository.store_rejects(session, start.load_id, inspected.rejects)
        await repository.write_counts(session, start.load_id, counts)
        rejected = inspected.rows_rejected
    outcome = FileOutcome("failed", code=failure.code, rows_rejected=rejected, trace_id=failure.trace)
    if await settle_file(session, start.file_id, outcome) is None:
        raise AlreadySettledError
    await handover.failed(session, start.load_id)
    await audit_file_settled(session, start.file_id, "failed")


# Settles a file and its load as failed: the rejected rows stored, the counts written, the hand-overs queued.
