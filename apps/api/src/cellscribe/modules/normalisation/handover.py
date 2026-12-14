from collections.abc import Sequence
from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.normalisation import health, health_repository, repository

ANALYSE = "analyse"
ROLLUP = "rollup"
ALERT_CHECK = "alert_check"
NOTIFY = "notify"


async def _low_days(session: AsyncSession, days: Sequence[date]) -> list[date]:
    threshold = await health_repository.health_threshold(session)
    scores = await health_repository.day_scores(session, days)
    return [
        day
        for day, each in scores.items()
        if each.expected > 0 and health.score(each.usable, each.expected) < threshold
    ]


async def failed(session: AsyncSession, load_id: UUID) -> None:
    await repository.enqueue(session, ANALYSE, {"load_id": str(load_id)}, f"{ANALYSE}:{load_id}")
    payload = {"load_id": str(load_id), "event": "parse_failed"}
    await repository.enqueue(session, NOTIFY, payload, f"{NOTIFY}:parse_failed:{load_id}")


async def loaded(session: AsyncSession, load_id: UUID, days: Sequence[date]) -> None:
    await repository.enqueue(session, ANALYSE, {"load_id": str(load_id)}, f"{ANALYSE}:{load_id}")
    named = [day.isoformat() for day in days]
    await repository.enqueue(session, ROLLUP, {"load_id": str(load_id), "days": named}, f"{ROLLUP}:{load_id}")
    for each in named:
        await repository.enqueue(session, ALERT_CHECK, {"day": each}, f"{ALERT_CHECK}:{each}")
    for low in await _low_days(session, days):
        payload = {"load_id": str(load_id), "day": low.isoformat(), "event": "data_health_low"}
        await repository.enqueue(session, NOTIFY, payload, f"{NOTIFY}:data_health_low:{low.isoformat()}")


# The jobs a settled load hands on in its own transaction: analyse, rollup, alert check and notify.
