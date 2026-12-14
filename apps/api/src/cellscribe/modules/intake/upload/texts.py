from datetime import UTC, datetime


def already_received(moment: datetime) -> str:
    at = moment.astimezone(UTC)
    return f"Already loaded on {at:%-d %b} at {at:%H:%M}, so it was refused."


# The upload's refusal texts as E3 states them.
