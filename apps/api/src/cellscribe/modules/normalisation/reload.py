from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, ProblemError, ProblemType
from cellscribe.modules.intake.service import file_progress, set_file_job
from cellscribe.modules.normalisation import reload_repository, repository
from cellscribe.modules.normalisation.load_schemas import FileLoadAccepted, JobRef
from cellscribe.modules.normalisation.load_texts import NOT_FAILED, NOT_RELOADABLE_TITLE, STILL_RUNNING
from cellscribe.modules.normalisation.reload_repository import FileState

NOT_RELOADABLE = ProblemType("/problems/file-not-reloadable", NOT_RELOADABLE_TITLE, 409)
OPEN_FILE_STATES = frozenset({"received", "checking", "loading"})
LOAD = "load"


def check_reloadable(found: FileState) -> None:
    if found.state in OPEN_FILE_STATES or found.last_load == "checking":
        raise ProblemError(NOT_RELOADABLE, STILL_RUNNING)
    if found.state != "failed" or found.last_load != "failed":
        raise ProblemError(NOT_RELOADABLE, NOT_FAILED)


async def reload_file(context: WorkspaceContext, asked: RequestKey, file_id: UUID) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        found = await reload_repository.file_state(session, file_id)
        if found is None:
            raise ProblemError(NOT_FOUND)
        check_reloadable(found)
        load_id = uuid7()
        await reload_repository.insert_load(session, load_id, file_id)
        payload = {"file_id": str(file_id), "load_id": str(load_id)}
        job = await repository.enqueue(session, LOAD, payload, f"{LOAD}:{load_id}")
        await set_file_job(session, file_id, job)
        await file_progress(session, file_id)
        await reload_repository.audit_reload(session, file_id, load_id)
        return Answer(202, FileLoadAccepted(file_id=file_id, load_id=load_id, job=JobRef(id=str(job))))

    return await run_once(context, asked, work)


# loadFileAgain: a failed file's new load row and its load job, written in one idempotent transaction.
