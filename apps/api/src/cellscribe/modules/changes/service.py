from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, require_match, require_updated
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import FORBIDDEN, NOT_FOUND, ProblemError
from cellscribe.modules.changes import repository, testpoints, views
from cellscribe.modules.changes import verification_repository as verifications
from cellscribe.modules.changes.common import VERIFICATION_RUNNING, JobRef, withheld
from cellscribe.modules.changes.cursor import decode_row, next_cursor
from cellscribe.modules.changes.register import VERIFY, register_change
from cellscribe.modules.changes.schemas import ChangeCounts, ChangeDetail, ChangePage
from cellscribe.modules.changes.verification_schemas import Verification, VerificationRerunAccepted
from cellscribe.modules.changes.verification_views import verification_view
from cellscribe.modules.network import service as network
from cellscribe.modules.workflow import service as workflow


async def read_page(
    session: AsyncSession, context: WorkspaceContext, verdict: str | None, bounds: tuple[str | None, int]
) -> ChangePage:
    cursor, limit = bounds
    offset = decode_row(cursor)
    rows = await repository.page(session, verdict, offset, limit + 1)
    shown = rows[:limit]
    look = await views.lookups(session, shown)
    found = await repository.counts(session)
    counts = ChangeCounts.model_validate(
        {
            "all": found["total"],
            "waiting": found["waiting"],
            "pass": found["pass"],
            "fail": found["fail"],
            "not_enough_data": found["not_enough_data"],
        }
    )
    can = Capability.CHANGES_REGISTER in context.capabilities
    hold = [] if can else [withheld("register", Capability.CHANGES_REGISTER, "Engineers register changes.")]
    return ChangePage(
        data=[views.row_view(each, look) for each in shown],
        next_cursor=next_cursor(offset, limit, len(rows)),
        total=int(found[verdict or "total"]) if verdict != "all" else int(found["total"]),
        counts=counts,
        allowed_actions=["register"] if can else [],
        withheld_actions=hold,
    )


async def read_change(session: AsyncSession, change_id: UUID) -> ChangeDetail:
    row = await repository.get(session, change_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    look = await views.lookups(session, [row])
    return views.detail_view(row, look, await verifications.history(session, change_id))


async def rerun(session: AsyncSession, change_id: UUID) -> Answer:
    row = await repository.get(session, change_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    if change_id in await verifications.running(session, [change_id]):
        raise ProblemError(VERIFICATION_RUNNING, "A comparison is already running for this change.")
    if row["status"] != "done" or row["v_id"] is None:
        raise ProblemError(FORBIDDEN, "There is no verdict to run again yet.")
    job = await repository.schedule(
        session,
        VERIFY,
        {"change_id": str(change_id), "rerun": True},
        f"verify:{change_id}:{uuid7().hex}",
        None,
    )
    await verifications.audit(session, "verification.rerun", change_id, {"job_id": job})
    return Answer(202, VerificationRerunAccepted(change_id=change_id, job=JobRef(id=str(job))))


async def read_verification(
    session: AsyncSession, context: WorkspaceContext, verification_id: UUID
) -> Verification:
    row = await verifications.get(session, verification_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    names = await workflow.member_names(session)
    running = row["change_id"] in await verifications.running(session, [row["change_id"]])
    return verification_view(row, names, running, context.capabilities)


async def accept(
    session: AsyncSession, context: WorkspaceContext, verification_id: UUID, expected: IfMatch
) -> Answer:
    row = await verifications.get(session, verification_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, row["version"])
    if not row["latest"] or row["accepted_by"] is not None:
        raise ProblemError(FORBIDDEN, "This verdict can't be accepted.")
    version = await verifications.accept(session, verification_id, expected.allowed())
    require_updated(0 if version is None else 1)
    await verifications.audit(
        session, "verification.accepted", row["change_id"], {"verification_id": str(verification_id)}
    )
    done = await read_verification(session, context, verification_id)
    return Answer(200, done, {"ETag": etag(done.version)})


async def read_test_points(session: AsyncSession, change_id: UUID, chosen: list[int]) -> testpoints.PointList:
    row = await repository.get(session, change_id)
    if row is None or row["status"] == "cancelled" or row["v_id"] is not None:
        raise ProblemError(NOT_FOUND)
    cells = [each for each in row["cell_ids"] if not chosen or each in chosen]
    return testpoints.propose(change_id, await network.cell_places(session, cells))


__all__ = [
    "accept",
    "read_change",
    "read_page",
    "read_test_points",
    "read_verification",
    "register_change",
    "rerun",
]


# Changes' service: register, list, read, run again, accept a verdict and propose test points.
