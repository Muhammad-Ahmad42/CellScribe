from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date, timedelta
from statistics import median
from uuid import UUID

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.results import texts
from cellscribe.modules.analysis.results.names import Lookups
from cellscribe.modules.analysis.v1 import triage_rules
from cellscribe.modules.analysis.v1.shared import (
    Band,
    CauseBrief,
    CauseState,
    ImpactUnit,
    IssueCell,
    KpiRef,
    LikelyCause,
    MissingReason,
    PersonRef,
    Spark,
)
from cellscribe.modules.analysis.v1.triage_schemas import IssueTriage
from cellscribe.modules.analysis.v1.triage_store import StateRow
from cellscribe.modules.analysis.v1.worklist_schemas import WorklistEpisodeRow, WorklistIssueRow
from cellscribe.modules.analysis.v1.worklist_units import Unit, main_slot
from cellscribe.modules.normalisation import service as normalisation

TREND_DAYS = 14


def missing(value: float | None) -> MissingReason | None:
    return None if value is not None else MissingReason(code="blank", text=texts.NO_VALUE)


def band_of(low: float | None, high: float | None) -> Band | None:
    return None if low is None or high is None else Band(low=float(low), high=float(high))


def kpi_ref(look: Lookups, slot: int) -> KpiRef:
    kpi = look.kpis[slot]
    return KpiRef(code=kpi.code, name=kpi.name, unit=kpi.unit, better=kpi.better)


@dataclass(frozen=True)
class EpisodeContext:
    look: Lookups
    names: Mapping[str, str]
    people: Mapping[UUID, PersonRef]
    day: date
    can: bool


def impact_of(look: Lookups, rows: list[RowMapping]) -> tuple[int | None, ImpactUnit | None]:
    found = look.impacts.get(rows[0]["slot"])
    unit = None if found is None else found.impact_unit
    if unit is None:
        return None, None
    column = "users" if unit == "users" else "failed"
    counts = [each[column] for each in rows if each[column] is not None]
    return (int(sum(counts)) if counts else None), unit


def cause_state(code: str | None, rows: list[RowMapping]) -> CauseState:
    if code is not None:
        return "named"
    return "not_enough_data" if all(each["not_enough_data"] for each in rows) else "none"


def _likely(row: RowMapping, names: Mapping[str, str], *, held: bool) -> LikelyCause | None:
    if row["cause_code"] is None:
        return None
    probability = float(row["probability"])
    allowed, withheld = texts.withheld(held, True)
    return LikelyCause(
        code=row["cause_code"],
        family=texts.family_name(row["cause_family"]),
        name=names.get(row["cause_code"]) or texts.humanise(row["cause_code"]),
        confidence_pct=texts.confidence_pct(probability),
        confidence_word=texts.confidence_word(probability),
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


async def _trend(session: AsyncSession, row: RowMapping) -> Spark:
    first = row["day"] - timedelta(days=TREND_DAYS - 1)
    points = await normalisation.cell_series(session, row["cell_id"], row["slot"], first, row["day"])
    values = [each.value for each in points] or [row["value"]]
    return Spark(values=values, band=band_of(row["band_low"], row["band_high"]), episode_from=None)


async def issue_row(
    session: AsyncSession,
    unit: Unit,
    look: Lookups,
    names: Mapping[str, str],
    extras: tuple[IssueTriage, bool],
) -> WorklistIssueRow:
    row = unit.main()
    cell = look.cells[row["cell_id"]]
    count, kind = impact_of(look, [row])
    return WorklistIssueRow(
        kind="issue",
        id=row["id"],
        rank=unit.rank,
        cell=IssueCell(id=cell.id, name=cell.name, site=cell.site_code, sector=cell.sector, band=cell.band),
        kpi=kpi_ref(look, row["slot"]),
        value=row["value"],
        normal=row["baseline"],
        missing_reason=missing(row["value"]),
        coverage=None,
        trend=await _trend(session, row),
        likely_cause=_likely(row, names, held=extras[1]),
        cause_state=cause_state(row["cause_code"], [row]),
        impact_count=count,
        impact_unit=kind,
        severity=row["severity"],
        triage=extras[0],
    )


def cause_brief(group: RowMapping, names: Mapping[str, str]) -> CauseBrief | None:
    code, pct = group["cause_code"], group["confidence_pct"]
    if code is None or pct is None or group["family"] is None:
        return None
    return CauseBrief(
        code=code,
        family=texts.family_name(group["family"]),
        name=names.get(code) or texts.humanise(code),
        confidence_pct=int(pct),
        confidence_word=texts.confidence_word(int(pct) / 100),
    )


def middle(rows: list[RowMapping], column: str) -> float | None:
    found = [float(each[column]) for each in rows if each[column] is not None]
    return float(median(found)) if found else None


async def _lead_values(
    session: AsyncSession, look: Lookups, lead: list[RowMapping], day: date
) -> list[float | None]:
    series = await normalisation.kpi_across(
        session,
        (lead[0]["slot"], look.kpis[lead[0]["slot"]].agg),
        [each["cell_id"] for each in lead],
        (day - timedelta(days=TREND_DAYS - 1), day),
    )
    return [each.value for each in series] or [None]


async def episode_row(
    session: AsyncSession,
    unit: Unit,
    group: RowMapping,
    context: EpisodeContext,
) -> WorklistEpisodeRow:
    look, names, people, can = context.look, context.names, context.people, context.can
    slot = main_slot(unit.rows)
    lead = [each for each in unit.rows if each["slot"] == slot]
    values = await _lead_values(session, look, lead, context.day)
    count, kind = impact_of(look, lead)
    cause = cause_brief(group, names)
    states = [StateRow(each["state"], each["owner_id"], None, each["version"]) for each in unit.rows]
    band = band_of(middle(lead, "band_low"), middle(lead, "band_high"))
    return WorklistEpisodeRow(
        kind="episode",
        id=unit.key,
        rank=unit.rank,
        name=texts.group_name(group["family"], group["site_count"], group["name"]),
        cell_count=group["cell_count"],
        days=max(1, (context.day - group["started_on"]).days + 1),
        kpi=kpi_ref(look, slot),
        value=values[-1],
        normal=middle(lead, "baseline"),
        missing_reason=missing(values[-1]),
        trend=Spark(values=values, band=band, episode_from=group["started_on"]),
        cause=cause,
        cause_state="named" if cause else cause_state(None, unit.rows),
        impact_count=count,
        impact_unit=kind,
        severity=group["severity"],
        triage=triage_rules.episode_view(states, dict(people), can=can),
    )


# The rows of a worklist page: an issue with its trend and cause, an episode with its KPI across its cells.
