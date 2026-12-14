from dataclasses import dataclass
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


# The shapes of one organisation's company sign-in settings, as the repository reads and writes them.
