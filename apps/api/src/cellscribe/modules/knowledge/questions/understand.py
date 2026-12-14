import re
from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.normalisation import service as normalisation

MAX_CELLS = 3
MAX_DAYS = 3
MAX_KPIS = 4
MONTHS = ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
TOKEN = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{2,}")
ISO_DAY = re.compile(r"\b(\d{4})-(\d{2})-(\d{2})\b")
SHORT_DAY = re.compile(r"\b(\d{1,2})\s+(" + "|".join(MONTHS) + r")[a-z]*\b", re.IGNORECASE)


@dataclass(frozen=True)
class Typed:
    cells: dict[str, int]
    days: tuple[date, ...]
    slots: tuple[int, ...]


def days_in(text: str, today: date) -> tuple[date, ...]:
    found: list[date] = []
    for year, month, day in ISO_DAY.findall(text):
        try:
            found.append(date(int(year), int(month), int(day)))
        except ValueError:
            continue
    for day, month in SHORT_DAY.findall(text):
        try:
            made = date(today.year, MONTHS.index(month.lower()[:3]) + 1, int(day))
        except ValueError:
            continue
        found.append(made if made <= today else made.replace(year=today.year - 1))
    lowered = text.lower()
    if "yesterday" in lowered:
        found.append(today - timedelta(days=1))
    if "today" in lowered:
        found.append(today)
    return tuple(dict.fromkeys(found))[:MAX_DAYS]


def looks_like_cell(token: str) -> bool:
    return "_" in token and any(each.isdigit() for each in token)


async def slots_in(session: AsyncSession, text: str) -> tuple[int, ...]:
    catalogue = await normalisation.kpi_catalogue(session)
    lowered = text.lower()
    named = [k.slot for k in catalogue if k.name.lower() in lowered or k.code in lowered.replace(" ", "_")]
    return tuple((named or [k.slot for k in catalogue])[:MAX_KPIS])


def unknown_cells(names: list[str]) -> ProblemError:
    first = names[0]
    detail = f"No cell called {first} in this workspace."
    error = FieldError(pointer="/text", detail=detail, code="unknown_cells")
    return ProblemError(VALIDATION, detail, [error])


async def understand(session: AsyncSession, text: str, today: date) -> Typed:
    tokens = list(dict.fromkeys(TOKEN.findall(text)))[:60]
    found = await normalisation.cells_by_name(session, tokens) if tokens else None
    known = {} if found is None else found.found
    missing = [token for token in tokens if token not in known and looks_like_cell(token)]
    if missing:
        raise unknown_cells(missing)
    cells = dict(list(known.items())[:MAX_CELLS])
    return Typed(cells, days_in(text, today), await slots_in(session, text))


# Turns a question into typed fields by plain rules: cells by name, days by date words, KPIs by name.
