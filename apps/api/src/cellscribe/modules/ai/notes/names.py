import re
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.text.escaping import escape_line
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.normalisation import service as normalisation

NAME_LIMIT = 100
PLACEHOLDER = re.compile(r"\{(cell|site|kpi)\}")
PLAIN_NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.\-/]{0,63}")
WORDS = {"cell": "this cell", "site": "the site", "kpi": "this KPI"}


@dataclass(frozen=True)
class Names:
    cell: str | None = None
    site: str | None = None
    kpi: str | None = None

    def value(self, key: str) -> str:
        return plain(getattr(self, key)) or WORDS[key]

    def tokens(self) -> tuple[str, ...]:
        return tuple(each for each in (plain(self.cell), plain(self.site), plain(self.kpi)) if each)


def plain(name: str | None) -> str | None:
    return name if name and PLAIN_NAME.fullmatch(name) else None


def fill(text: str, names: Names) -> str:
    return PLACEHOLDER.sub(lambda found: names.value(found.group(1)), text)


def fill_segments(segments: list[dict[str, Any]], names: Names) -> list[dict[str, Any]]:
    return [{"text": fill(each["text"], names)} if "text" in each else each for each in segments]


async def issue_names(session: AsyncSession, issue_id: UUID) -> Names:
    row = await analysis.issue_row(session, issue_id)
    if row is None:
        return Names()
    place = (await normalisation.cell_names(session, [row["cell_id"]])).get(row["cell_id"])
    catalogue = await normalisation.kpi_catalogue(session, with_retired=True)
    kpi = next((each.name for each in catalogue if each.slot == row["slot"]), None)
    return Names(
        shown(None if place is None else place.name),
        shown(None if place is None else place.site_code),
        shown(kpi),
    )


def shown(name: str | None) -> str | None:
    return plain(None if not name else escape_line(name, NAME_LIMIT))


# The cell, site and KPI names of an issue, filled into a note after the model answers; never into a prompt.
