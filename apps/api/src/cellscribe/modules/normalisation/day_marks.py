from collections.abc import Sequence
from datetime import UTC, date, datetime, time, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from cellscribe.core.zones import day_start
from cellscribe.modules.intake.service import FileExpectation
from cellscribe.modules.normalisation.load_schemas import LoadFile, PartialMark, StaleMark

LATE_AFTER = timedelta(minutes=30)


def hhmm(moment: time | None) -> str | None:
    return None if moment is None else moment.strftime("%H:%M")


def usual_moment(day: date, usual: time, zone: ZoneInfo) -> datetime:
    return datetime.combine(day, usual, tzinfo=zone).astimezone(UTC)


def _row(name: str, state: str, usual: time, due: datetime) -> LoadFile:
    return LoadFile.model_validate(
        {
            "load_id": None,
            "file_id": None,
            "file_name": name,
            "via": None,
            "received_at": None,
            "usual_at": hhmm(usual),
            "expected_by": due,
            "rows_read": None,
            "rows_rejected": None,
            "slash_zero": None,
            "nil": None,
            "health_score": None,
            "state": state,
            "step": None,
            "replaced_at": None,
            "replaced_by_name": None,
            "duplicate_of": None,
        }
    )


def missing_files(
    day: date, items: Sequence[FileExpectation], now: datetime, zone: ZoneInfo
) -> list[LoadFile]:
    found: list[LoadFile] = []
    over = day_start(day + timedelta(days=1), zone)
    for item in items:
        if item.paused or item.usual_arrival is None:
            continue
        due = usual_moment(day, item.usual_arrival, zone)
        state = "not_received" if now >= over else "late" if now >= due + LATE_AFTER else None
        gap = max(item.expected_daily or 0, 1) - item.files_received
        if state is not None and gap > 0:
            found += [_row(item.name, state, item.usual_arrival, due) for _ in range(gap)]
    return found


def partial_mark(items: Sequence[FileExpectation], load_id: UUID) -> PartialMark | None:
    wanted = [item for item in items if not item.paused and item.expected_daily]
    expected = sum(item.expected_daily or 0 for item in wanted)
    loaded = sum(min(item.files_loaded, item.expected_daily or 0) for item in wanted)
    if expected < 1 or loaded >= expected:
        return None
    return PartialMark(files_loaded=loaded, files_expected=expected, load_id=load_id)


def stale_mark(
    last_file: datetime | None, items: Sequence[FileExpectation], hours: float, now: datetime
) -> StaleMark | None:
    if last_file is None or now - last_file <= timedelta(hours=hours):
        return None
    usual = min((item.usual_arrival for item in items if item.usual_arrival is not None), default=None)
    return StaleMark(last_file_at=last_file, usual_at=hhmm(usual))


# The marks derived at read time: files late or not received, the partial mark and the stale mark.
