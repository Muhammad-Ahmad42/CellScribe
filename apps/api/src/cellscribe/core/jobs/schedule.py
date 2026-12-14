from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import datetime, time
from typing import Literal

Every = Literal["minute", "day"]
FanOut = Literal["none", "chains"]


@dataclass(frozen=True)
class Entry:
    kind: str
    every: Every
    at: time = time(0, 0)
    fan_out: FanOut = "none"


@dataclass(frozen=True)
class Planned:
    kind: str
    dedupe_key: str
    payload: Mapping[str, object] = field(default_factory=dict)


SCHEDULE = (
    Entry("job_sweep", "minute"),
    Entry("file_sweep", "minute"),
    Entry("approval_expiry", "minute"),
    Entry("schedule_scan", "minute"),
    Entry("partition_upkeep", "day", time(0, 5)),
    Entry("prune", "day", time(1, 0)),
    Entry("purge", "day", time(1, 30)),
    Entry("audit_verify", "day", time(2, 0), "chains"),
    Entry("audit_digest", "day", time(3, 0)),
)


def period(entry: Entry, now: datetime) -> str | None:
    if now.utcoffset() is None:
        raise ValueError("the scheduler's clock is timezone-aware UTC")
    if entry.every == "minute":
        return now.strftime("%Y-%m-%dT%H:%M")
    if now.timetz().replace(tzinfo=None) < entry.at:
        return None
    return now.date().isoformat()


def chain_jobs(entry: Entry, when: str, workspaces: list[str], organisations: list[str]) -> list[Planned]:
    chains = [
        *(("event", scope) for scope in workspaces),
        *(("org_event", scope) for scope in organisations),
        ("platform_event", "platform"),
    ]
    return [
        Planned(entry.kind, f"{entry.kind}:{kind}:{scope}:{when}", {"chain": kind, "scope": scope})
        for kind, scope in chains
    ]


# What the scheduler enqueues and when (UTC, proposed): one dedupe key per kind, period and chain.
