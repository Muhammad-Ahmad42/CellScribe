from datetime import date, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.zones import day_start, zone_on
from cellscribe.modules.ai.facts import rows
from cellscribe.modules.ai.facts.resolve import Resolved
from cellscribe.modules.ai.facts.schemas import (
    FILE_ROWS,
    Fact,
    FactBaseline,
    FactFile,
    FactKpi,
    FactLoad,
    FactPacket,
    FactPeriod,
    FactScope,
    Named,
)
from cellscribe.modules.intake import service as intake
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import KpiSetting

WINDOW_DAYS = 56


def _kpi(kpi: KpiSetting) -> FactKpi:
    return FactKpi(
        code=kpi.code,
        name=kpi.name,
        unit=kpi.unit,
        agg="ratio" if kpi.agg == "availability" else kpi.agg,
        numerator_label=None,
        denominator_label=None,
        weight_kpi_name=None,
        approximate=False,
    )


async def _scope(session: AsyncSession, fact: Resolved) -> FactScope:
    names = await normalisation.cell_names(session, list(fact.cells))
    listed = [Named(id=each.id, name=each.name) for each in names.values()][:25]
    site = next(iter(names.values())).site_code if len(names) == 1 else None
    return FactScope(cells=listed, cell_count=len(fact.cells), site=site)


async def _period(session: AsyncSession, day: date) -> FactPeriod:
    zone = await zone_on(session, day)
    return FactPeriod(grain="day", from_=day_start(day, zone), to=day_start(day + timedelta(days=1), zone))


async def _baseline(session: AsyncSession, fact: Resolved) -> FactBaseline | None:
    if fact.kind != "baseline":
        return None
    found = await normalisation.baselines_for_day(session, fact.day, [fact.slot], list(fact.cells[:1]))
    base = found.get((fact.cells[0], fact.slot))
    if base is None or base.p10 is None or base.p90 is None:
        return None
    return FactBaseline(
        window_days=WINDOW_DAYS,
        days_used=base.days_used,
        window_end=base.window_end,
        p10=base.p10,
        p90=base.p90,
    )


async def _load(session: AsyncSession, load_id: UUID) -> FactLoad | None:
    origin = await intake.load_origin(session, load_id)
    file = None if origin is None else await intake.file_by_id(session, origin.file_id)
    if origin is None or file is None:
        return None
    mailbox = origin.source_kind == "mailbox"
    shown = FactFile(
        name=file.name,
        sha256=bytes(file.sha256).hex(),
        received_at=file.received_at,
        via="mailbox" if mailbox else "upload",
        uploaded_by_name=None,
        mailbox_name=origin.source_name if mailbox else None,
        message_id=None,
        retained_until=None,
        removed_at=None,
    )
    return FactLoad(id=load_id, state="current", loaded_at=file.received_at, superseded_by=None, file=shown)


async def build_fact(session: AsyncSession, fact: Resolved) -> Fact:
    kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session, with_retired=True)}
    kpi = kpis[fact.slot]
    loads = [each for each in [await _load(session, one) for one in fact.loads] if each is not None]
    page = await rows.build_page(session, fact, kpi, None, FILE_ROWS)
    packet = (
        None
        if fact.packet is None
        else FactPacket(id=fact.packet.id, sha256=fact.packet.hash, created_at=fact.packet.created_at)
    )
    return Fact(
        id=fact.id,
        kind=fact.kind,
        value=fact.value,
        unit=fact.unit,
        kpi=_kpi(kpi),
        scope=await _scope(session, fact),
        period=await _period(session, fact.day),
        baseline=await _baseline(session, fact),
        loads=loads,
        rows=page,
        packet=packet,
    )


# Builds getFact's answer from a resolved fact: KPI, scope, period, baseline, loads, files, rows, packet.
