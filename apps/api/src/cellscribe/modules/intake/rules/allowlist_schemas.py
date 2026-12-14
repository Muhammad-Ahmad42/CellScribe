import re
from datetime import datetime
from typing import Literal, Self
from uuid import UUID

from pydantic import Field, model_validator

from cellscribe.modules.intake.people import PersonRef
from cellscribe.modules.intake.rules.shared import Strict, WithheldAction
from cellscribe.modules.intake.untrusted import CONTROL_POINTS, HIDDEN_POINTS

LABEL = r"[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?"
ADDRESS_OR_DOMAIN = rf"^(?:[^@\s]+@|@){LABEL}(?:\.{LABEL})+$"
EXACT_ADDRESS = re.compile(ADDRESS_OR_DOMAIN)
UNSAFE_POINTS = HIDDEN_POINTS | CONTROL_POINTS


class SenderEntry(Strict):
    id: UUID
    pattern: str = Field(min_length=1, max_length=254)
    kind: Literal["address", "domain"]
    note: str | None = Field(max_length=120)
    added_by: PersonRef
    added_at: datetime


class SenderEntryCreate(Strict):
    pattern: str = Field(min_length=3, max_length=254, pattern=ADDRESS_OR_DOMAIN)
    note: str | None = Field(default=None, max_length=120)

    @model_validator(mode="after")
    def visible(self) -> Self:
        if any(ord(character) in UNSAFE_POINTS for character in self.pattern):
            raise ValueError("an address or domain has no hidden or control characters")
        return self


class SenderEntryPage(Strict):
    data: list[SenderEntry]
    next_cursor: str | None
    withheld_actions: list[WithheldAction]


# The allowlist's request and response models, as the contract's SenderEntry schemas give them.
