from collections.abc import Mapping
from typing import Any

from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.delivery.packs.schemas import PackCell, PackCellPage
from cellscribe.modules.delivery.reports.cursor import decode_row, encode_row


def default_slot(kpis: list[Mapping[str, Any]]) -> int:
    below = [each for each in kpis if each["status"] == "below"]
    return int((below or kpis)[0]["slot"])


def cell_page(row: Mapping[str, Any], kpi: int | None, cursor: str | None, limit: int) -> PackCellPage:
    pack = (row["structure"] or {}).get("pack")
    if not pack or not pack["kpis"]:
        raise ProblemError(NOT_FOUND)
    slots = {int(each["slot"]) for each in pack["kpis"]}
    slot = default_slot(pack["kpis"]) if kpi is None else kpi
    if slot not in slots:
        error = FieldError(pointer="/kpi", detail="is not one of this pack's KPIs", code="unknown_kpi")
        raise ProblemError(VALIDATION, errors=[error])
    lines = pack["cells"][str(slot)]
    start = decode_row(cursor)
    shown = lines[start : start + limit]
    more = start + limit < len(lines)
    return PackCellPage(
        data=[
            PackCell(
                rank=each["rank"],
                cell={"id": each["cell_id"], "name": each["name"]},
                value=each["value"],
                missing_reason=None,
                drag=each["drag"],
            )
            for each in shown
        ],
        next_cursor=encode_row(start + limit) if more else None,
        total=int(pack.get("totals", {}).get(str(slot), len(lines))),
        kpi_slot=slot,
    )


# One page of the cells pulling a pack's KPI down, read from the frozen pack by row offset.
