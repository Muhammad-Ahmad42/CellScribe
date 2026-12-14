from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from datetime import datetime
from importlib import import_module
from typing import Protocol
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs import decisions

NOTE = "note"
NOTE_PORT = "cellscribe.modules.ai.service"


@dataclass(frozen=True)
class NumberCheck:
    matched: int
    total: int
    held_back: int


@dataclass(frozen=True)
class SubjectInfo:
    title: str
    label: str
    content_hash: str
    severity: str | None = None
    number_check: NumberCheck | None = None
    detail: str | None = None
    built_at: datetime | None = None
    sent_at: datetime | None = None
    target_nav: str = "worklist.issue"
    target_params: Mapping[str, str] = field(default_factory=dict)
    editors: frozenset[UUID] = frozenset()
    superseded: bool = False
    why: str | None = None
    version: int | None = None


@dataclass(frozen=True)
class Verdict:
    ok: bool
    reason: str | None = None


class SubjectPort(Protocol):
    async def describe(self, session: AsyncSession, ids: Sequence[UUID]) -> Mapping[UUID, SubjectInfo]: ...

    async def check(self, session: AsyncSession, subject_id: UUID, content_hash: str) -> Verdict: ...


PORTS: dict[str, SubjectPort] = {}
PAYLOAD_KEYS: dict[str, str] = {NOTE: "note_id"}
decisions.register_decision(NOTE, "note_decision")


def register_subject(subject_type: str, port: SubjectPort, decision_kind: str | None = None) -> None:
    PORTS[subject_type] = port
    if decision_kind is not None:
        decisions.register_decision(subject_type, decision_kind)


def port_of(subject_type: str) -> SubjectPort | None:
    if subject_type == NOTE and NOTE not in PORTS:
        import_module(NOTE_PORT)
    return PORTS.get(subject_type)


def decision_kind(subject_type: str) -> str | None:
    return decisions.decision_kind(subject_type)


def payload_key(subject_type: str) -> str:
    return PAYLOAD_KEYS.get(subject_type, "subject_id")


# The subject registry: each owner registers how its item is described and checked, and its decision job kind.
