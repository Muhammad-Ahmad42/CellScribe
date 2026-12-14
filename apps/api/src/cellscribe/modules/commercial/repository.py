from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

SUBSCRIPTION = text(
    "SELECT plan_code, plan_name, limits, features, status, term_start, term_end "
    "FROM commercial.workspace_subscription()"
)
OTHER_PLANS = text(
    "SELECT code, name, limits FROM commercial.plan WHERE active AND code <> :code ORDER BY code"
)
MONTH = text(
    "SELECT max(active_cells), sum(reports), sum(model_tokens), max(day), count(*) "
    "FROM commercial.usage_day WHERE day >= :first AND day < :next"
)
PERIODS = text(
    "SELECT DISTINCT to_char(day, 'YYYY-MM') AS month FROM commercial.usage_day ORDER BY month DESC LIMIT 24"
)
LATEST_CELLS = text("SELECT active_cells FROM commercial.usage_day ORDER BY day DESC LIMIT 1")


@dataclass(frozen=True)
class SubscriptionRow:
    code: str
    name: str
    limits: dict[str, object]
    features: list[str]
    status: str
    term_start: date
    term_end: date | None


@dataclass(frozen=True)
class PlanRow:
    code: str
    name: str
    limits: dict[str, object]


@dataclass(frozen=True)
class MonthRow:
    workspace_id: UUID
    active_cells: int
    reports: int
    model_tokens: int
    last_day: date


async def subscription(session: AsyncSession) -> SubscriptionRow | None:
    row = (await session.execute(SUBSCRIPTION)).first()
    if row is None:
        return None
    limits = row[2] if isinstance(row[2], dict) else {}
    return SubscriptionRow(
        str(row[0]), str(row[1]), limits, [str(each) for each in row[3]], str(row[4]), row[5], row[6]
    )


async def other_plans(session: AsyncSession, code: str) -> list[PlanRow]:
    rows = await session.execute(OTHER_PLANS, {"code": code})
    return [PlanRow(str(r[0]), str(r[1]), r[2] if isinstance(r[2], dict) else {}) for r in rows]


async def month(session: AsyncSession, workspace_id: UUID, first: date, after: date) -> MonthRow | None:
    row = (await session.execute(MONTH, {"first": first, "next": after})).first()
    if row is None or not row[4]:
        return None
    return MonthRow(workspace_id, int(row[0] or 0), int(row[1] or 0), int(row[2] or 0), row[3])


async def periods(session: AsyncSession) -> list[str]:
    return [str(row[0]) for row in await session.execute(PERIODS)]


async def latest_cells(session: AsyncSession) -> int | None:
    value = await session.scalar(LATEST_CELLS)
    return None if value is None else int(value)


# J18's reads: the subscription through its definer, the plans on offer, and a month of daily usage.
