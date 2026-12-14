from dataclasses import dataclass
from datetime import UTC, datetime, time, timedelta, tzinfo

from cellscribe.modules.intake.sources.schemas import LastFileState, SourceStateName, StaleMark

LATE_AFTER = timedelta(minutes=30)
OPEN_FILE_STATES = frozenset({"received", "checking", "loading"})
FAILED_FILE_STATES = frozenset({"failed", "infected"})


@dataclass(frozen=True)
class Facts:
    kind: str
    paused: bool
    mailbox_state: str | None
    usual_arrival: time | None
    last_state: LastFileState | None
    last_received_at: datetime | None


def stale_mark(
    last_file_at: datetime | None, usual_at: str | None, hours: float, now: datetime
) -> StaleMark | None:
    if last_file_at is None or now - last_file_at <= timedelta(hours=hours):
        return None
    return StaleMark(last_file_at=last_file_at, usual_at=usual_at)


def last_file_state(file_state: str, columns_unmapped: int | None) -> LastFileState:
    if file_state in OPEN_FILE_STATES:
        return "checking"
    if file_state in FAILED_FILE_STATES:
        return "failed"
    return "partial" if columns_unmapped else "loaded"


def is_late(usual: time, last_received_at: datetime, now: datetime, zone: tzinfo) -> bool:
    today = now.astimezone(zone).date()
    due = datetime.combine(today, usual, tzinfo=zone).astimezone(UTC)
    return now >= due + LATE_AFTER and last_received_at < due


def source_state(facts: Facts, now: datetime, zone: tzinfo) -> SourceStateName:
    if facts.mailbox_state == "disconnected":
        return "disconnected"
    if facts.paused:
        return "paused"
    if facts.last_state == "failed":
        return "failing"
    if facts.last_state is None or facts.last_received_at is None:
        return "waiting"
    if facts.kind == "upload":
        return "ready"
    late = facts.usual_arrival is not None and is_late(facts.usual_arrival, facts.last_received_at, now, zone)
    return "late" if late else "receiving"


# The source's pill worked out at read time: late is 30 minutes past today's usual arrival in the zone.
