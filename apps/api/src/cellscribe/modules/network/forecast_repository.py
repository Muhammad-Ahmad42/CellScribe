from collections.abc import Sequence

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.service import (
    ForecastCount,
    ForecastRow,
    count_forecasts,
    latest_forecasts,
)

Counted = ForecastCount


async def page(
    session: AsyncSession, cells: Sequence[int] | None, offset: int, limit: int
) -> list[ForecastRow]:
    return await latest_forecasts(session, cells, offset, limit)


async def counted(session: AsyncSession, cells: Sequence[int] | None) -> Counted:
    return await count_forecasts(session, cells)


__all__ = ["Counted", "ForecastRow", "counted", "page"]


# Network's handle on analysis's published forecast read: the latest row per cell and their count.
