from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.delivery.shared import Strict


class Target(Strict):
    nav_id: str = Field(min_length=1)
    params: dict[str, str]


class Item(Strict):
    id: UUID
    kind: str
    created_at: datetime
    read_at: datetime | None
    target: Target | None
    subject_state: Literal["open", "decided", "gone"]
    params: dict[str, Any]


class ItemPage(Strict):
    data: list[Item]
    next_cursor: str | None = Field(min_length=1)


class Count(Strict):
    count: int = Field(ge=0)


class ReadAll(Strict):
    up_to: datetime


# The contract's notification models: one item with its resolved params and target, a page, counts.
