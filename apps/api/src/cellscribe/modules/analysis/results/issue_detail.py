from uuid import UUID

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.analysis.results import detail_repository, signature_repository, texts
from cellscribe.modules.analysis.results.ai_reads import cause_labels, note_id_of
from cellscribe.modules.analysis.results.cause_names import cause_names
from cellscribe.modules.analysis.results.evidence import build_evidence, build_signature, condition_items
from cellscribe.modules.analysis.results.issue_schemas import (
    Cause,
    CauseLabel,
    EpisodeRef,
    Evidence,
    ImpactCount,
    ImpactCounts,
    Issue,
    IssueCell,
    KpiRef,
    MissingReason,
    NotEnoughData,
    RunRef,
    SignatureMatch,
)
from cellscribe.modules.analysis.results.marks import first_load, partial_mark, stale_mark
from cellscribe.modules.analysis.results.names import Lookups, lookups_for
from cellscribe.modules.analysis.results.schemas import Band
from cellscribe.modules.normalisation.service import KpiImpact


def _count(value: int | None, reason: str | None) -> ImpactCount:
    if value is not None:
        return ImpactCount(value=value, missing_reason=None)
    return ImpactCount(value=None, missing_reason=reason or texts.NOT_COUNTED_HERE)


def _episode(row: RowMapping, kpi_name: str) -> EpisodeRef | None:
    if row["group_id"] is not None:
        return EpisodeRef(
            id=row["group_id"],
            name=texts.group_name(row["group_family"], row["group_sites"], row["group_name"]),
            started_on=row["ep_start"] or row["day"],
            network_wide=True,
            cell_count=row["group_cells"],
        )
    if row["ep_long"]:
        return EpisodeRef(
            id=row["episode_id"],
            name=texts.episode_name(kpi_name, row["ep_start"]),
            started_on=row["ep_start"],
            network_wide=False,
            cell_count=1,
        )
    return None


def _causes(
    rows: list[RowMapping], names: dict[str, str], row: RowMapping, held: bool, labels: dict[str, CauseLabel]
) -> list[Cause]:
    current = row["run_state"] == "done" and row["run_superseded"] is None
    allowed, withheld = texts.withheld(held, current)
    found: list[Cause] = []
    for each in rows:
        probability = float(each["probability"])
        name = names.get(each["code"]) or texts.humanise(each["code"])
        found.append(
            Cause(
                code=each["code"],
                family=texts.family_name(each["family"]),
                name=name,
                line=texts.cause_line(each["evidence"] or {}, name),
                confidence_pct=texts.confidence_pct(probability),
                confidence_word=texts.confidence_word(probability),
                signature_id=each["signature_id"],
                label=labels.get(each["code"]),
                allowed_actions=allowed,
                withheld_actions=withheld,
            )
        )
    return found


async def get_issue(context: WorkspaceContext, issue_id: UUID) -> Issue:
    async with context.transaction() as session:
        row = await detail_repository.issue_row(session, issue_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        return await _issue(session, row, context)


async def _issue(session: AsyncSession, row: RowMapping, context: WorkspaceContext) -> Issue:
    look = await lookups_for(session, [row["cell_id"]])
    kpi, cell, impact = look.kpis[row["slot"]], look.cells[row["cell_id"]], look.impacts.get(row["slot"])
    causes = list(await detail_repository.cause_rows(session, row["id"]))
    held = Capability.ISSUES_LABEL in context.capabilities
    unit = None if impact is None else impact.impact_unit
    count = row["users"] if unit == "users" else row["failed"] if unit else None
    evidence = await _evidence(session, causes, row, look)
    return Issue(
        id=row["id"],
        cell=IssueCell(id=cell.id, name=cell.name, site=cell.site_code, sector=cell.sector, band=cell.band),
        kpi=KpiRef(code=kpi.code, name=kpi.name, unit=kpi.unit, better=kpi.better),
        day=row["day"],
        run=_run_ref(row),
        value=row["value"],
        normal=row["baseline"],
        band=_band(row),
        gap=row["gap"],
        lowest_in_days=row["lowest_in_days"] or None,
        baseline_window_days=row["baseline_days"] or None,
        coverage=None,
        partial=await partial_mark(session, row["day"]),
        stale=await stale_mark(session),
        severity=row["severity"],
        severity_reason=texts.severity_text(row["severity_reason"]),
        impact=_impact_counts(row, impact),
        episode=_episode(row, kpi.name),
        causes=_causes(
            causes, await cause_names(session), row, held, await cause_labels(session, context, row["id"])
        ),
        not_enough_data=await _not_enough(session, row),
        evidence=evidence,
        signature=await _fired(session, causes, row, look),
        note_id=await note_id_of(session, row["id"]),
        missing_reason=None if row["value"] is not None else MissingReason(code="blank", text=texts.NO_VALUE),
        impact_count=count,
        impact_unit=unit,
    )


def _impact_counts(row: RowMapping, impact: KpiImpact | None) -> ImpactCounts:
    return ImpactCounts(
        failed=_count(row["failed"], row["failed_missing"]),
        attempts=_count(row["attempts"], row["attempts_missing"]),
        users=_count(row["users"], row["users_missing"]),
        attempt_noun=(impact.attempt_noun if impact and impact.attempt_noun else "attempts"),
        user_note=None if impact is None else impact.user_note,
    )


def _run_ref(row: RowMapping) -> RunRef:
    return RunRef(
        id=row["run_id"],
        kind=row["run_kind"],
        day=row["day"],
        state=row["run_state"],
        superseded_by=row["run_superseded"],
    )


def _band(row: RowMapping) -> Band | None:
    low, high = row["band_low"], row["band_high"]
    return None if low is None or high is None else Band(low=low, high=high)


async def _not_enough(session: AsyncSession, row: RowMapping) -> NotEnoughData | None:
    if not row["not_enough_data"]:
        return None
    load = await detail_repository.run_load(session, row["run_id"]) or await first_load(session, row["day"])
    return None if load is None else NotEnoughData(reason=texts.TOO_FEW_DAYS, load_id=load)


async def _evidence(
    session: AsyncSession, causes: list[RowMapping], row: RowMapping, look: Lookups
) -> list[Evidence]:
    if not causes:
        return []
    stored = causes[0]["evidence"] or {}
    if not stored.get("items"):
        by_code = {each.code: each for each in look.kpis.values()}
        stored = {**stored, "items": condition_items(stored, by_code, row["cell_id"])}
    return await build_evidence(session, stored, row["day"])


async def _fired(
    session: AsyncSession, causes: list[RowMapping], row: RowMapping, look: Lookups
) -> SignatureMatch | None:
    found = next((each for each in causes if each["signature_id"] is not None), None)
    sig = None if found is None else await signature_repository.one_signature(session, found["signature_id"])
    if found is None or sig is None:
        return None
    latest = await signature_repository.latest_counted_day(session)
    counted = {} if latest is None else await signature_repository.counts(session, latest, [sig["id"]])
    by_code = {each.code: each for each in look.kpis.values()}
    listed = (found["evidence"] or {}).get("conditions") or []
    met = {
        each["kpi"]: bool(each["met"])
        for each in listed
        if isinstance(each, dict) and "kpi" in each and "met" in each
    }
    return await build_signature(session, sig, row, by_code, (counted.get(sig["id"]), met))


# The getIssue read: D4's issue with its cell, KPI, run, impact counts, causes, evidence and signature.
