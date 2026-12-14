import json
from datetime import datetime
from pathlib import Path
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.seed.analysis_records import Run, RunLoad, RunStep
from cellscribe.seed.load_records import ColumnMap, Group, Health, Kpi, Load, Record, Source, Upload

SEED_FILE = Path(__file__).resolve().parents[5] / "infra" / "seed" / "cellscribe-seed.json"


class Organisation(Record):
    id: UUID
    name: str
    kind: Literal["operator", "msp"]


class Workspace(Record):
    id: UUID
    organisation_id: UUID
    name: str
    time_zone: str
    data_region: str


class Person(Record):
    id: UUID
    display_name: str
    email: str
    locale: str


class Membership(Record):
    person: UUID
    workspace: UUID
    role: str
    started_at: datetime
    active: bool


class OrgAdmin(Record):
    organisation: UUID
    person: UUID


class Invitation(Record):
    id: UUID
    organisation: UUID
    workspace: UUID
    role: str
    email: str
    invited_by: UUID
    created_at: datetime
    expires_at: datetime


class Job(Record):
    id: int
    workspace: UUID
    kind: str
    state: Literal["waiting", "running", "failed"]
    step: str | None
    attempts: int
    max_attempts: int
    created_at: datetime
    run_after: datetime
    started_at: datetime | None
    failed_at: datetime | None
    trace: str | None
    payload: dict[str, UUID]


class AgentSetting(Record):
    workspace: UUID
    inside_domains: list[str]


class Sender(Record):
    id: UUID
    workspace: UUID
    pattern: str
    kind: Literal["address", "domain"]
    note: str | None
    added_at: datetime


class ListMember(Record):
    address: str
    name: str
    added_at: datetime


class RecipientList(Record):
    id: UUID
    change_id: UUID
    approval_id: UUID
    workspace: UUID
    name: str
    created_by: UUID
    approved_by: UUID
    created_at: datetime
    decided_at: datetime
    members: list[ListMember]


class Mailbox(Record):
    id: UUID
    workspace: UUID
    address: str
    state: Literal["connected"]
    state_since: datetime


class SeedData(BaseModel):
    model_config = ConfigDict(frozen=True, extra="ignore")

    clock: datetime
    organisations: list[Organisation]
    workspaces: list[Workspace]
    people: list[Person]
    memberships: list[Membership]
    org_admins: list[OrgAdmin]
    invitations: list[Invitation]
    jobs: list[Job]
    kpis: list[Kpi] = Field(default_factory=list)
    groups: list[Group] = Field(default_factory=list)
    sources: list[Source] = Field(default_factory=list)
    column_maps: list[ColumnMap] = Field(default_factory=list)
    files: list[Upload] = Field(default_factory=list)
    loads: list[Load] = Field(default_factory=list)
    source_health: list[Health] = Field(default_factory=list)
    runs: list[Run] = Field(default_factory=list)
    run_steps: list[RunStep] = Field(default_factory=list)
    run_loads: list[RunLoad] = Field(default_factory=list)
    agent_settings: list[AgentSetting] = Field(default_factory=list)
    sender_allowlist: list[Sender] = Field(default_factory=list)
    recipient_lists: list[RecipientList] = Field(default_factory=list)
    mailboxes: list[Mailbox] = Field(default_factory=list)


def read_seed(path: Path = SEED_FILE) -> SeedData:
    return SeedData.model_validate(json.loads(path.read_text(encoding="utf-8")))


# The seed file's records as strict models; its expected answers are for the tests, not the loader.
