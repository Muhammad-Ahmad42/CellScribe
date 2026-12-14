from collections.abc import Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.registry import JobRegistry, JobSubject
from cellscribe.core.queue import repository
from cellscribe.core.queue.repository import JobRow
from cellscribe.core.queue.schemas import FileInProgress, JobFile, JobTarget

RUNNING_LIMIT = 200


async def resolve(
    session: AsyncSession, registry: JobRegistry, job_ids: Sequence[int]
) -> dict[int, JobSubject]:
    if not job_ids:
        return {}
    grouped: dict[str, dict[int, dict[str, UUID]]] = {}
    for job_id, kind, ids in await repository.payload_ids(session, job_ids):
        grouped.setdefault(kind, {})[job_id] = ids
    found: dict[int, JobSubject] = {}
    for kind, payloads in grouped.items():
        resolver = registry.resolver(kind)
        if resolver is not None:
            found.update(await resolver(session, payloads))
    return found


def job_file(subject: JobSubject | None) -> JobFile | None:
    if subject is None or subject.file_name is None:
        return None
    return JobFile(name=subject.file_name, load_id=subject.load_id)


def job_target(subject: JobSubject | None) -> JobTarget | None:
    if subject is None or subject.target_kind is None or subject.target_id is None:
        return None
    return JobTarget(kind=subject.target_kind, id=subject.target_id)


def _in_progress(row: JobRow, subject: JobSubject, registry: JobRegistry) -> FileInProgress | None:
    if subject.file_name is None:
        return None
    step = registry.step_text(row.kind, row.step) or registry.label(row.kind)
    since = row.started_at or row.queued_at
    return FileInProgress(name=subject.file_name, load_id=subject.load_id, step=step, since=since)


async def files_in_progress(session: AsyncSession, registry: JobRegistry) -> list[FileInProgress]:
    rows = await repository.page(session, "running", None, RUNNING_LIMIT)
    subjects = await resolve(session, registry, [row.id for row in rows])
    found = [_in_progress(row, subjects[row.id], registry) for row in rows if row.id in subjects]
    return [item for item in found if item is not None]


# F4's subjects (B121): each kind's resolver turns its jobs' payload IDs into a file and a target.
