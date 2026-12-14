from datetime import date
from statistics import median

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.analysis.results import issue_repository
from cellscribe.modules.analysis.v1.cell_schemas import (
    CellNeighbour,
    CellNeighbours,
    CellRef,
    CellState,
    Handover,
    NeighbourFinding,
)
from cellscribe.modules.analysis.v1.cell_service import refuse_unassigned
from cellscribe.modules.analysis.v1.cell_states import STATE_ORDER, states_on
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import NeighbourRow

MIN_ATTEMPTS = 100
FAILING_GAP = 10.0


def _normal(rows: list[NeighbourRow]) -> float | None:
    found = [each.success for each in rows if each.success is not None and each.attempts > 0]
    return round(float(median(found)), 1) if found else None


def _handover(row: NeighbourRow, normal: float | None) -> Handover | None:
    if row.attempts == 0 and row.success is None:
        return None
    return Handover(value=row.success, normal=normal, attempts=row.attempts)


def _findings(
    rows: list[NeighbourRow], states: dict[int, CellState], normal: float | None, day: date
) -> list[NeighbourFinding]:
    found = []
    for each in rows:
        ref = CellRef(id=each.id, name=each.name)
        if states[each.id] == "no_data":
            found.append(
                NeighbourFinding(
                    kind="neighbour_outage", cell=ref, value=None, normal=None, unit=None, day=day
                )
            )
        elif _fails(each, normal):
            found.append(
                NeighbourFinding(
                    kind="failing_handover_pair",
                    cell=ref,
                    value=each.success,
                    normal=normal,
                    unit="%",
                    day=day,
                )
            )
    return found


def _fails(row: NeighbourRow, normal: float | None) -> bool:
    if normal is None or row.success is None or row.attempts < MIN_ATTEMPTS:
        return False
    return row.success < normal - FAILING_GAP


async def list_cell_neighbours(context: WorkspaceContext, cell_id: int, day: date | None) -> CellNeighbours:
    refuse_unassigned(context)
    async with context.transaction() as session:
        if await normalisation.cell_full(session, cell_id) is None:
            raise ProblemError(NOT_FOUND)
        chosen = day or await issue_repository.latest_day(session)
        rows = await normalisation.neighbours(session, cell_id)
        states = await states_on(session, chosen, [each.id for each in rows])
    normal = _normal(rows)
    ordered = sorted(rows, key=lambda each: (STATE_ORDER[states[each.id]], each.name))
    return CellNeighbours(
        cell_id=cell_id,
        day=chosen,
        data=[
            CellNeighbour(
                cell=CellRef(id=each.id, name=each.name),
                site=each.site_code,
                state=states[each.id],
                handover=_handover(each, normal),
            )
            for each in ordered
        ],
        findings=[] if chosen is None else _findings(ordered, states, normal, chosen),
    )


# The listCellNeighbours read: a cell's neighbours on a day with handover to each and the day's findings.
