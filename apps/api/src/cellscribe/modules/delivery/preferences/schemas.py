from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

EventKind = Literal["approval_requested", "alert", "report_sent", "quarantine_held", "service_alert"]
KIND_ORDER: tuple[EventKind, ...] = (
    "approval_requested",
    "alert",
    "report_sent",
    "quarantine_held",
    "service_alert",
)


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class Channels(Strict):
    email: bool
    chat: bool | None = None


class NotificationPreference(Strict):
    event_kind: EventKind
    channels: Channels
    locked: bool


class NotificationPreferences(Strict):
    workspace_id: UUID
    preferences: list[NotificationPreference]


class PreferenceChoice(Strict):
    event_kind: EventKind
    channels: Channels


class NotificationPreferencesUpdate(Strict):
    preferences: list[PreferenceChoice] = Field(max_length=5)


# J2's models: a person's choices in a workspace, and the whole set they replace.
