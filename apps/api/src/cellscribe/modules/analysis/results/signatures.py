from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from typing import Any
from uuid import UUID

from sqlalchemy import RowMapping

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.zones import day_start, zone_on
from cellscribe.modules.analysis.results import cursors, rules, signature_repository, texts
from cellscribe.modules.analysis.results.issue_schemas import MissingReason
from cellscribe.modules.analysis.results.list_schemas import (
    FaultSignature,
    FaultSignaturePage,
    SignatureIssue,
    SignatureIssuePage,
    SignatureKpi,
)
from cellscribe.modules.analysis.results.marks import stale_mark
from cellscribe.modules.analysis.results.names import lookups_for
from cellscribe.modules.analysis.results.signature_repository import Counts, IssueAfter
from cellscribe.modules.normalisation.service import KpiSetting

NOT_COUNTED = MissingReason(code="not_counted", text=texts.NO_COUNTS)


@dataclass(frozen=True)
class Entry:
    item: FaultSignature
    today: int
    total: int
    last: date | None


def signature_kpis(rule: dict[str, Any], by_code: Mapping[str, KpiSetting]) -> list[SignatureKpi]:
    found: list[SignatureKpi] = []
    for cond in rules.conditions(rule):
        kpi = by_code.get(cond.kpi)
        found.append(
            SignatureKpi(
                kpi_name=kpi.name if kpi else texts.humanise(cond.kpi),
                condition=rules.condition_text(cond, kpi.unit if kpi else ""),
            )
        )
    return found


def _entry(
    row: RowMapping, by_code: Mapping[str, KpiSetting], found: Counts | None, counted: bool
) -> Entry | None:
    kpis = signature_kpis(row["rule"], by_code)
    if not kpis:
        return None
    today = found.today if found else 0
    total = found.total if found else 0
    item = FaultSignature(
        id=row["id"],
        code=row["code"],
        family=row["family"],
        name=row["name"],
        kpis=kpis,
        fired_cells_today=today if counted else None,
        fired_90d=total if counted else None,
        last_fired_day=found.last_day if found else None,
        counts_missing=None if counted else NOT_COUNTED,
        version=row["version"],
    )
    return Entry(item, today, total, item.last_fired_day)


def ordered(entries: list[Entry], sort: str) -> list[Entry]:
    field, desc = sort.lstrip("-"), sort.startswith("-")
    found = sorted(entries, key=lambda each: (each.item.name.casefold(), str(each.item.id)))
    if field == "name":
        return sorted(found, key=lambda each: each.item.name.casefold(), reverse=desc)

    def key(each: Entry) -> tuple[int, int]:
        value = {
            "fired_cells_today": each.item.fired_cells_today,
            "fired_90d": each.item.fired_90d,
            "last_fired_day": None if each.last is None else each.last.toordinal(),
        }[field]
        return (1, 0) if value is None else (0, -value if desc else value)

    return sorted(found, key=key)


async def list_signatures(
    context: WorkspaceContext, family: str | None, sort: str, cursor: str | None, limit: int
) -> FaultSignaturePage:
    found = cursors.decode(cursor, {"id"})
    now = datetime.now(UTC)
    async with context.transaction() as session:
        latest = await signature_repository.latest_counted_day(session)
        rows = await signature_repository.signatures(session, family)
        look = await lookups_for(session, [])
        by_code = {each.code: each for each in look.kpis.values()}
        counted = {} if latest is None else await signature_repository.counts(session, latest)
        stale = await stale_mark(session, now)
        as_of = (
            now if latest is None else day_start(latest + timedelta(days=1), await zone_on(session, latest))
        )
    entries = [e for row in rows if (e := _entry(row, by_code, counted.get(row["id"]), latest is not None))]
    page, more = _slice(ordered(entries, sort), found, limit)
    return FaultSignaturePage(
        data=[each.item for each in page], next_cursor=more, as_of=as_of.astimezone(UTC), stale=stale
    )


def _slice(
    entries: Sequence[Entry], found: dict[str, object] | None, limit: int
) -> tuple[list[Entry], str | None]:
    start = 0
    if found is not None:
        ids = [str(each.item.id) for each in entries]
        if cursors.text_of(found, "id") not in ids:
            raise cursors.refused()
        start = ids.index(cursors.text_of(found, "id")) + 1
    page = list(entries[start : start + limit])
    more = cursors.encode({"id": str(page[-1].item.id)}) if start + limit < len(entries) else None
    return page, more


async def list_signature_issues(
    context: WorkspaceContext, signature_id: UUID, cursor: str | None, limit: int
) -> SignatureIssuePage:
    found = cursors.decode(cursor, {"day", "rank", "id"})
    after = None if found is None else _after(found)
    async with context.transaction() as session:
        if await signature_repository.one_signature(session, signature_id) is None:
            raise ProblemError(NOT_FOUND)
        rows = list(await signature_repository.signature_issues(session, signature_id, after, limit + 1))
        look = await lookups_for(session, [each["cell_id"] for each in rows[:limit]])
    data = [
        SignatureIssue(
            id=r["id"],
            cell_name=look.cells[r["cell_id"]].name,
            kpi_name=look.kpis[r["slot"]].name,
            severity=r["severity"],
            day=r["day"],
        )
        for r in rows[:limit]
    ]
    last = rows[limit - 1] if len(rows) > limit else None
    more = (
        None
        if last is None
        else cursors.encode({"day": last["day"].isoformat(), "rank": last["rank"], "id": str(last["id"])})
    )
    return SignatureIssuePage(data=data, next_cursor=more)


def _after(found: dict[str, object]) -> IssueAfter:
    try:
        return IssueAfter(
            date.fromisoformat(cursors.text_of(found, "day")),
            cursors.whole(found, "rank"),
            UUID(cursors.text_of(found, "id")),
        )
    except ValueError as error:
        raise cursors.refused() from error


# The reads of D7: the fault signatures with their counts over current runs, and the issues one raised.
