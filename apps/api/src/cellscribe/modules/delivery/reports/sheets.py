from collections.abc import Mapping
from typing import Any

from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.delivery.reports import cursor
from cellscribe.modules.delivery.reports.schemas import SheetPage


def sheet_page(report: Mapping[str, Any], sheet_id: str, limit: int, after: str | None) -> SheetPage:
    found = next(
        (each for each in (report["structure"] or {}).get("sheets", []) if each["id"] == sheet_id), None
    )
    if found is None:
        raise ProblemError(NOT_FOUND)
    start = cursor.decode_row(after)
    rows = found["rows"][start : start + limit]
    more = start + limit < len(found["rows"])
    return SheetPage(
        kind="table",
        columns=found["columns"],
        data=rows,
        total=len(found["rows"]),
        next_cursor=cursor.encode_row(start + limit) if more else None,
    )


# One page of a report's table sheet, read from the frozen manifest by row offset.
