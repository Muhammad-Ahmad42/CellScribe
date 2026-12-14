import re
from dataclasses import dataclass
from uuid import UUID

PLATFORM_PREFIX = "platform"
MAX_KEY_LENGTH = 1024
_PART = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$")
_WORKSPACE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")


def _checked_part(part: str) -> str:
    if not isinstance(part, str) or not _PART.fullmatch(part) or ".." in part:
        raise ValueError("a key part is letters, digits, dot, dash or underscore, with no '..'")
    return part


@dataclass(frozen=True)
class StorageKey:
    value: str

    def __post_init__(self) -> None:
        if not isinstance(self.value, str) or len(self.value) > MAX_KEY_LENGTH:
            raise ValueError("a storage key is text of at most 1024 characters")
        prefix, *parts = self.value.split("/")
        if prefix != PLATFORM_PREFIX and not _WORKSPACE.fullmatch(prefix):
            raise ValueError("a storage key starts with a workspace ID or the platform prefix")
        if not parts:
            raise ValueError("a storage key names an object below its prefix")
        for part in parts:
            _checked_part(part)

    @property
    def workspace_id(self) -> UUID | None:
        prefix = self.value.split("/", 1)[0]
        return None if prefix == PLATFORM_PREFIX else UUID(prefix)

    @property
    def name(self) -> str:
        return self.value.rsplit("/", 1)[1]


def workspace_key(workspace_id: UUID, *parts: str) -> StorageKey:
    if not isinstance(workspace_id, UUID):
        raise TypeError("a workspace key takes a parsed workspace UUID")
    return StorageKey("/".join([str(workspace_id), *(_checked_part(part) for part in parts)]))


def platform_key(*parts: str) -> StorageKey:
    return StorageKey("/".join([PLATFORM_PREFIX, *(_checked_part(part) for part in parts)]))


# The key builder: every key starts with a workspace ID or the platform prefix, in checked parts only.
