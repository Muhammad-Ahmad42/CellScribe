from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

SEMVER = r"^[0-9]+\.[0-9]+\.[0-9]+$"


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class WorkspaceRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class DeviceCodeCreate(Strict):
    owner_id: UUID


class DeviceCodeIssued(Strict):
    code: str | None
    owner: PersonRef
    expires_at: datetime


class DeviceEnrolment(Strict):
    code: str = Field(min_length=8, max_length=16)
    device_token: str = Field(pattern=r"^[A-Za-z0-9_-]{43}$", repr=False)
    model: str = Field(min_length=1, max_length=500)
    os_version: str = Field(min_length=1, max_length=64)
    app_version: str = Field(pattern=SEMVER, max_length=32)
    platform: Literal["android", "ios"]


class DeviceEnrolled(Strict):
    device_id: UUID
    workspace: WorkspaceRef
    user: PersonRef


class WithheldAction(Strict):
    action: Literal["revoke", "issue_code"]
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class Device(Strict):
    id: UUID
    model: str = Field(min_length=1)
    os: str = Field(min_length=1)
    app_version: str
    owner: PersonRef
    enrolled_at: datetime
    last_seen_at: datetime | None
    state: Literal["active", "silent"]
    silent_days: int | None = Field(ge=3)
    allowed_actions: list[Literal["revoke"]]
    withheld_actions: list[WithheldAction]


class DevicePage(Strict):
    data: list[Device]
    next_cursor: str | None
    total: int = Field(ge=0)
    silent_count: int = Field(ge=0)
    allowed_actions: list[Literal["issue_code"]]
    withheld_actions: list[WithheldAction]


class FieldConfig(Strict):
    server_name: str = Field(min_length=1)
    issuer: str = Field(min_length=1)
    client_id: str = Field(min_length=1)
    min_app_version: str = Field(pattern=SEMVER)


class DevicePerson(Strict):
    id: UUID
    name: str = Field(min_length=1)
    role: str = Field(min_length=1)


class DeviceWorkspace(Strict):
    id: UUID
    name: str = Field(min_length=1)
    zone: str = Field(min_length=1)


class SpeedTestServer(Strict):
    name: str = Field(min_length=1)
    url: str = Field(min_length=1)
    token: str = Field(min_length=1)
    expires_at: datetime


class DeviceSession(Strict):
    device_id: UUID
    person: DevicePerson
    workspace: DeviceWorkspace
    device_name: str = Field(min_length=1)
    capabilities: list[str]
    flags: list[str]
    min_app_version: str = Field(pattern=SEMVER)
    server_time: datetime
    speed_test_server: SpeedTestServer | None = None


# The device contract's models: codes, enrolment, J16's device page, the field config and the device session.
