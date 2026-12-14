from dataclasses import dataclass, field, replace
from datetime import datetime
from uuid import UUID

Fingerprint = tuple[str, str, str]


@dataclass(frozen=True)
class MappingRow:
    group: str
    role: str
    workspace_id: UUID


@dataclass(frozen=True)
class ProviderCheck:
    result: str
    tested_at: datetime
    reason: str | None
    group_count: int | None
    fingerprint: Fingerprint


@dataclass(frozen=True)
class SsoRecord:
    enabled: bool = False
    protocol: str = "oidc"
    provider_url: str | None = None
    client_id: str | None = None
    sealed_secret: bytes | None = None
    domains: tuple[str, ...] = ()
    mappings: tuple[MappingRow, ...] = ()
    last_test: ProviderCheck | None = None
    version: int = 1

    @property
    def fingerprint(self) -> Fingerprint:
        return (self.protocol, self.provider_url or "", self.client_id or "")


@dataclass
class SsoStore:
    records: dict[UUID, SsoRecord] = field(default_factory=dict)

    def read(self, organisation_id: UUID) -> SsoRecord:
        return self.records.get(organisation_id, SsoRecord())

    def save(self, organisation_id: UUID, record: SsoRecord) -> SsoRecord:
        kept = replace(record, version=self.read(organisation_id).version + 1)
        self.records[organisation_id] = kept
        return kept

    def note_test(self, organisation_id: UUID, check: ProviderCheck) -> None:
        self.records[organisation_id] = replace(self.read(organisation_id), last_test=check)


STORE = SsoStore()


# The settings kept in this process until an organisation-level table exists: one record per organisation.
