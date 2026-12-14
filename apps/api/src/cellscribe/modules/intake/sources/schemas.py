import re
from datetime import datetime
from typing import Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StrictBool, field_validator, model_validator

from cellscribe.modules.intake.mailboxes.schemas import Mailbox
from cellscribe.modules.intake.people import PersonRef
from cellscribe.modules.intake.sources.last_test import SourceTest

SourceKind = Literal["mailbox", "upload"]
SourceStateName = Literal["receiving", "ready", "waiting", "late", "paused", "failing", "disconnected"]
SourceAction = Literal["test", "pause", "resume", "set_usual_arrival"]
LastFileState = Literal["checking", "loaded", "partial", "failed"]
WithheldCode = Literal["missing_capability", "nothing_arrived"]
ARRIVAL = re.compile(r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$")


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class SourceLastFile(Strict):
    file_id: UUID
    name: str = Field(min_length=1)
    received_at: datetime
    uploaded_by: PersonRef | None
    load_id: UUID | None
    state: LastFileState
    health_score: int | None = Field(ge=0, le=100)
    reason: str | None = Field(min_length=1)


class WithheldAction(Strict):
    action: SourceAction
    code: WithheldCode
    reason: str = Field(min_length=1)
    required_roles: list[str]


class Source(Strict):
    id: UUID
    kind: SourceKind
    name: str = Field(min_length=1)
    state: SourceStateName
    paused_at: datetime | None
    paused_by: PersonRef | None
    usual_arrival: str | None = Field(pattern=ARRIVAL.pattern)
    last_file: SourceLastFile | None
    last_test: SourceTest | None
    mailbox: Mailbox | None
    version: int = Field(ge=1)
    allowed_actions: list[SourceAction]
    withheld_actions: list[WithheldAction]


class StaleMark(Strict):
    last_file_at: datetime
    usual_at: str | None = Field(pattern=ARRIVAL.pattern)


class SourcePage(Strict):
    data: list[Source]
    next_cursor: str | None = Field(min_length=1)
    stale: StaleMark | None
    partial: list[SourceKind] | None


class SourceUpdate(Strict):
    paused: StrictBool | None = None
    usual_arrival: str | None = Field(default=None, pattern=ARRIVAL.pattern, strict=True)

    @field_validator("paused", mode="before")
    @classmethod
    def paused_is_a_boolean(cls, value: object) -> object:
        if value is None:
            raise ValueError("paused must be true or false")
        return value

    @model_validator(mode="after")
    def at_least_one(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("send at least one field")
        return self


# The contract's Source, SourcePage and SourceUpdate with the last file and the withheld actions.
