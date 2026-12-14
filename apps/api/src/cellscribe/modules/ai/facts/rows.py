import base64
import json
from datetime import date

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.ai.facts.resolve import Resolved
from cellscribe.modules.ai.facts.schemas import FactColumn, FactRow, FactRowPage
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import FactSource, KpiSetting

Order = tuple[int, int]


def encode(after: Order) -> str:
    raw = json.dumps({"row": after[0], "cell": after[1]}).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def decode(cursor: str | None) -> Order | None:
    if cursor is None:
        return None
    try:
        body = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        return (int(body["row"]), int(body["cell"]))
    except (ValueError, KeyError, TypeError):
        return None


def slice_page(
    items: list[FactSource], after: Order | None, limit: int
) -> tuple[list[FactSource], str | None]:
    ordered = sorted(items, key=lambda each: (each.file_row, each.cell_id))
    left = [each for each in ordered if after is None or (each.file_row, each.cell_id) > after]
    page = left[:limit]
    more = len(left) > limit
    return page, encode((page[-1].file_row, page[-1].cell_id)) if more and page else None


async def source_rows(session: AsyncSession, fact: Resolved) -> list[FactSource]:
    found = await normalisation.fact_sources(session, fact.day, fact.cells, [fact.slot])
    return list(found.values())


def _row(
    source: FactSource, names: dict[int, str], value: float | None, kpi: KpiSetting, day: date
) -> FactRow:
    return FactRow(
        file_row=source.file_row,
        load_id=source.load_id,
        values={"cell": names.get(source.cell_id, ""), "day": day.isoformat(), kpi.code: value},
        missing={} if value is not None else {kpi.code: "blank"},
        marks=[],
    )


async def build_page(
    session: AsyncSession, fact: Resolved, kpi: KpiSetting, cursor: str | None, limit: int
) -> FactRowPage:
    sources = await source_rows(session, fact)
    page, more = slice_page(sources, decode(cursor), limit)
    ids = [each.cell_id for each in page]
    names = {k: v.name for k, v in (await normalisation.cell_names(session, ids)).items()} if ids else {}
    taken = await normalisation.day_values(session, fact.day, [fact.slot], ids) if ids else []
    by_cell = {each.cell_id: each.slots[fact.slot].val for each in taken if fact.slot in each.slots}
    rows = [_row(each, names, by_cell.get(each.cell_id), kpi, fact.day) for each in page]
    columns = [
        FactColumn(key="cell", unit=None, numeric=False),
        FactColumn(key="day", unit=None, numeric=False),
        FactColumn(key=kpi.code, unit=kpi.unit, numeric=True),
    ]
    return FactRowPage(
        columns=columns, data=rows, total=len(sources), next_cursor=more, removed_at=None, kept_for_days=None
    )


# Pages a fact's source rows by file row, 25 first and more by cursor, with the cell, day and KPI columns.
