from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta


@dataclass(frozen=True)
class Shift:
    offset: timedelta
    days: int = 0

    def at(self, value: datetime) -> datetime:
        return value + self.offset

    def on(self, value: date) -> date:
        return value + timedelta(days=self.days)


def shift_for(clock: datetime, now: datetime | None = None, literal: bool = False) -> Shift:
    if literal:
        return Shift(timedelta(0))
    moment = now or datetime.now(UTC)
    return Shift(moment - clock, (moment.date() - clock.astimezone(UTC).date()).days)


# Moves fixture times by now minus the reference morning and days by the whole days between (none: --literal).
