from dataclasses import dataclass
from typing import Annotated

from fastapi import Query


@dataclass(frozen=True)
class Page:
    limit: int
    cursor: str | None


def page_of(
    limit: Annotated[int, Query(ge=1, le=200, description="Rows per page.")] = 50,
    cursor: Annotated[str | None, Query(min_length=1, max_length=400, description="The next page.")] = None,
) -> Page:
    return Page(limit, cursor)


# The page query shared by the agent's lists: the size and the opaque cursor.
