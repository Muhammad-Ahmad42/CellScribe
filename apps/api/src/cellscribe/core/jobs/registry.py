import re
from collections.abc import Callable, Coroutine, Mapping
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Literal
from uuid import UUID

from cellscribe.core.releases import RELEASE_TIER, Release, is_in_release

if TYPE_CHECKING:
    from sqlalchemy.ext.asyncio import AsyncSession

    from cellscribe.core.jobs.context import JobContext

Scope = Literal["workspace", "platform"]
TargetKind = Literal["load", "run", "email", "report"]
Handler = Callable[["JobContext"], Coroutine[object, object, None]]


@dataclass(frozen=True)
class JobSubject:
    file_name: str | None = None
    load_id: UUID | None = None
    target_kind: TargetKind | None = None
    target_id: UUID | None = None


PayloadIds = Mapping[int, Mapping[str, UUID]]
SubjectResolver = Callable[["AsyncSession", PayloadIds], Coroutine[object, object, Mapping[int, JobSubject]]]

SEND_KIND = "send"
SEND_ATTEMPTS = 3
INTERNAL_ATTEMPTS = 5
DEFAULT_TIMEOUT_SECONDS = 900
FALLBACK_LABEL = "Background job"
_NAME = re.compile(r"^[a-z][a-z0-9_]{0,63}$")


def attempt_limit(kind: str) -> int:
    return SEND_ATTEMPTS if kind == SEND_KIND else INTERNAL_ATTEMPTS


@dataclass(frozen=True)
class JobKind:
    name: str
    scope: Scope
    handler: Handler
    label: str
    release: Release = Release.MVP
    timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS
    steps: Mapping[str, str] = field(default_factory=dict)
    subjects: SubjectResolver | None = None

    @property
    def attempts(self) -> int:
        return attempt_limit(self.name)


class JobRegistry:
    def __init__(self) -> None:
        self._kinds: dict[str, JobKind] = {}

    def register(self, kind: JobKind) -> JobKind:
        if not _NAME.fullmatch(kind.name):
            raise ValueError(f"job kind names are snake_case, got {kind.name!r}")
        if kind.name in self._kinds:
            raise ValueError(f"job kind {kind.name!r} is already registered")
        if not 1 <= kind.timeout_seconds <= 3600:
            raise ValueError("a job kind's timeout is 1 to 3600 seconds")
        self._kinds[kind.name] = kind
        return kind

    def get(self, name: str) -> JobKind | None:
        return self._kinds.get(name)

    def names(self, scope: Scope, tier: Release = RELEASE_TIER) -> list[str]:
        return sorted(
            name
            for name, kind in self._kinds.items()
            if kind.scope == scope and is_in_release(kind.release, tier)
        )

    def label(self, name: str) -> str:
        found = self._kinds.get(name)
        return found.label if found is not None else FALLBACK_LABEL

    def resolver(self, name: str) -> SubjectResolver | None:
        found = self._kinds.get(name)
        return found.subjects if found is not None else None

    def step_text(self, name: str, step: str | None) -> str | None:
        found = self._kinds.get(name)
        if found is None or step is None:
            return None
        return found.steps.get(step)


# The job registry: each module registers kind → handler with scope, release, label, steps, timeout, subjects.
