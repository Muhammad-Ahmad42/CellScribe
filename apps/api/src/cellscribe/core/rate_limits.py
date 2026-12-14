import hashlib
import math
from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

LONGEST_WINDOW_SECONDS = 86400
TAKE = text(
    "WITH w AS (SELECT date_bin(make_interval(secs => CAST(:width AS double precision)), now(), "
    "timestamptz 'epoch') AS start) "
    "INSERT INTO core.rate_limit AS r (bucket, window_start, count) SELECT :bucket, w.start, 1 FROM w "
    "ON CONFLICT (bucket, window_start) DO UPDATE SET count = r.count + 1 WHERE r.count < :limit "
    "RETURNING r.count"
)
SECONDS_LEFT = text("SELECT :width - mod(extract(epoch FROM now()), CAST(:width AS numeric))")


@dataclass(frozen=True)
class Rule:
    scope: str
    limit: int
    window_seconds: int

    def __post_init__(self) -> None:
        if not self.scope or ":" in self.scope:
            raise ValueError("a rate rule needs a scope without a colon")
        if self.limit < 1 or not 1 <= self.window_seconds <= LONGEST_WINDOW_SECONDS:
            raise ValueError("a rate rule needs a limit of at least 1 and a window of one second to one day")


@dataclass(frozen=True)
class Verdict:
    allowed: bool
    retry_after: int


def bucket(rule: Rule, subject: str) -> str:
    return f"{rule.scope}:{hashlib.sha256(subject.encode()).hexdigest()}"


async def take(session: AsyncSession, rule: Rule, subject: str) -> Verdict:
    values = {"bucket": bucket(rule, subject), "width": rule.window_seconds, "limit": rule.limit}
    if await session.scalar(TAKE, values) is not None:
        return Verdict(allowed=True, retry_after=0)
    left = await session.scalar(SECONDS_LEFT, {"width": rule.window_seconds})
    return Verdict(allowed=False, retry_after=max(1, math.ceil(float(left or 0))))


# Fixed-window request counts in core.rate_limit, keyed by a scope and the subject's hash, never the subject.
