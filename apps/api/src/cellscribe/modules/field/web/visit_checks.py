from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.core.zones import local_day, zone_on
from cellscribe.modules.field.web import change_reads, net_reads, visit_repository
from cellscribe.modules.field.web.net_reads import CellPlace
from cellscribe.modules.field.web.proposals import ProposedPoint, propose
from cellscribe.modules.field.web.schemas_visit import VisitCreate

NOT_A_FIELD_ENGINEER = "Choose a field engineer of this workspace."
KINDS_ORIGIN = {"complaint": "complaint", "change": "change"}


def refuse(pointer: str, detail: str, code: str | None = None) -> ProblemError:
    error = FieldError(
        pointer=pointer, detail=detail, code="unknown_cells" if code == "unknown_cells" else None
    )
    return ProblemError(VALIDATION, errors=[error])


async def checked_cells(session: AsyncSession, ids: list[int]) -> list[CellPlace]:
    found = {cell.id: cell for cell in await net_reads.cells_by_id(session, ids)}
    for index, cell_id in enumerate(ids):
        if cell_id not in found:
            raise refuse(
                f"/cell_ids/{index}", f"No cell with the key {cell_id} in this workspace.", "unknown_cells"
            )
    places = [found[cell_id] for cell_id in ids]
    if any(place.site_id is None for place in places) or len({place.site_id for place in places}) > 1:
        raise refuse("/cell_ids", "Keep the cells to one site.")
    return places


async def checked_assignee(session: AsyncSession, assignee: UUID | None) -> None:
    if assignee is None:
        return
    engineers = {person for person, _ in await visit_repository.field_engineers(session)}
    if assignee not in engineers:
        raise refuse("/assignee_id", NOT_A_FIELD_ENGINEER)


async def checked_day(session: AsyncSession, due_at: datetime) -> None:
    now = datetime.now(UTC)
    zone = await zone_on(session, now.date())
    if local_day(due_at, zone) < local_day(now, zone):
        raise refuse("/due_at", "Choose today or a later day.")


async def checked_change(session: AsyncSession, body: VisitCreate) -> None:
    if body.kind != "change":
        if body.change_id is not None:
            raise refuse("/change_id", "Only a change validation names a change.")
        return
    if body.change_id is None or await change_reads.change_row(session, body.change_id) is None:
        raise refuse("/change_id", "Choose the change.")
    if await change_reads.latest_verification(session, body.change_id) is not None:
        raise refuse("/change_id", "This change was already judged.")


def chosen_points(body: VisitCreate, places: list[CellPlace]) -> list[ProposedPoint]:
    if body.change_id is None or not body.test_point_ids:
        if body.test_point_ids:
            raise refuse("/test_point_ids/0", "Test points belong to a change.")
        return []
    offered = {point.id: point for point in propose(body.change_id, places)}
    chosen: list[ProposedPoint] = []
    for index, point_id in enumerate(body.test_point_ids):
        if point_id not in offered:
            raise refuse(f"/test_point_ids/{index}", "This point is not one proposed for the change.")
        chosen.append(offered[point_id])
    return chosen


async def checked_tests(session: AsyncSession, plan_id: UUID) -> list[str]:
    steps = await visit_repository.plan_steps(session, plan_id)
    if steps is None:
        raise refuse("/test_plan_id", "Choose a test plan.")
    valid = [step for step in steps if step in ("download", "upload", "latency", "web")]
    return valid or ["download", "upload", "latency", "web"]


# The planner's checks for a new visit: cells on one site, a field engineer, a day, a change and its points.
