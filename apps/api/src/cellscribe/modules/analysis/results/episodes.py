from datetime import UTC, date, datetime, timedelta
from statistics import median
from typing import Any
from uuid import UUID

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.analysis.results import cursors, episode_repository, issue_repository, texts
from cellscribe.modules.analysis.results.episode_repository import EpisodeAfter
from cellscribe.modules.analysis.results.list_schemas import Episode, EpisodeCause, EpisodePage
from cellscribe.modules.analysis.results.names import Lookups, lookups_for
from cellscribe.modules.analysis.results.schemas import Band, Spark
from cellscribe.modules.normalisation import service as normalisation

TREND_DAYS = 14


async def _spark(session: AsyncSession, main: RowMapping | None, day: date, started: date) -> Spark:
    if main is None:
        return Spark(values=[None], band=None, episode_from=started)
    first = day - timedelta(days=TREND_DAYS - 1)
    columns: list[list[float | None]] = []
    for cell in main["cells"]:
        points = await normalisation.cell_series(session, cell, main["slot"], first, day)
        columns.append([each.value for each in points])
    length = max((len(each) for each in columns), default=0)
    values = [_middle([col[at] for col in columns if at < len(col)]) for at in range(length)] or [None]
    low, high = main["band_low"], main["band_high"]
    band = None if low is None or high is None else Band(low=float(low), high=float(high))
    return Spark(values=values, band=band, episode_from=started)


def _middle(items: list[float | None]) -> float | None:
    present = [each for each in items if each is not None]
    return float(median(present)) if present else None


def _episode(row: RowMapping, names: list[str], spark: Spark) -> Episode:
    cause = None
    if row["family"] is not None and row["confidence_pct"] is not None:
        pct = int(row["confidence_pct"])
        cause = EpisodeCause(
            family=texts.family_name(row["family"]),
            confidence_pct=pct,
            confidence_word=texts.confidence_word(pct / 100),
        )
    return Episode(
        id=row["id"],
        name=row["name"],
        severity=row["severity"],
        start=row["started_on"].isoformat(),
        end=None if row["ended_on"] is None else row["ended_on"].isoformat(),
        cell_count=row["cell_count"],
        site_count=row["site_count"],
        kpi_short_names=names,
        cause=cause,
        spark=spark,
    )


def _names(row: RowMapping, slots: dict[Any, list[int]], look: Lookups) -> list[str]:
    chosen = list(row["kpi_slots"] or slots.get(row["id"], []))
    found = [look.kpis[each].name for each in chosen if each in look.kpis]
    return found or ["KPI"]


def _after(found: dict[str, object] | None) -> EpisodeAfter | None:
    if found is None:
        return None
    try:
        return EpisodeAfter(
            cursors.whole(found, "s"),
            -cursors.whole(found, "n"),
            date.fromisoformat(cursors.text_of(found, "d")),
            UUID(cursors.text_of(found, "id")),
        )
    except ValueError as error:
        raise cursors.refused() from error


async def list_episodes(
    context: WorkspaceContext, run_id: UUID, cursor: str | None, limit: int
) -> EpisodePage:
    after = _after(cursors.decode(cursor, {"s", "n", "d", "id"}))
    async with context.transaction() as session:
        run = await issue_repository.run_row(session, run_id)
        if run is None:
            raise ProblemError(NOT_FOUND)
        rows = list(await episode_repository.groups(session, run_id, after, limit + 1))
        ids = [each["id"] for each in rows[:limit]]
        mains = await episode_repository.main_kpis(session, ids) if ids else {}
        slots = await episode_repository.slots_of(session, ids) if ids else {}
        look = await lookups_for(session, [])
        data = [
            _episode(
                each,
                _names(each, slots, look),
                await _spark(session, mains.get(each["id"]), run["day"], each["started_on"]),
            )
            for each in rows[:limit]
        ]
    last = rows[limit - 1] if len(rows) > limit else None
    more = (
        None
        if last is None
        else cursors.encode(
            {
                "s": last["sev"],
                "n": last["cell_count"],
                "d": last["started_on"].isoformat(),
                "id": str(last["id"]),
            }
        )
    )
    return EpisodePage(data=data, next_cursor=more, checked_at=datetime.now(UTC))


# The listEpisodes read: a run's network-wide episodes by severity, cells and start, with a main-KPI spark.
