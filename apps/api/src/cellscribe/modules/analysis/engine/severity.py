from cellscribe.modules.analysis.engine.constants import (
    LONG_EPISODE_DAYS,
    TOP_RANK,
    Z_CRITICAL,
    Z_MAJOR,
)
from cellscribe.modules.analysis.schemas import Severity

LEVELS: tuple[Severity, ...] = ("minor", "major", "critical")


def from_deviation(z: float | None) -> tuple[Severity, str]:
    if z is None:
        return "minor", "alarm_only"
    if z >= Z_CRITICAL:
        return "critical", "extreme_deviation"
    if z >= Z_MAJOR:
        return "major", "large_deviation"
    return "minor", "moderate_deviation"


def raised(level: Severity) -> Severity:
    return LEVELS[min(LEVELS.index(level) + 1, len(LEVELS) - 1)]


def escalate(
    level: Severity, reason: str, rank: int, episode_days: int, not_enough_data: bool
) -> tuple[Severity, str]:
    if not_enough_data:
        return level, reason
    if episode_days >= LONG_EPISODE_DAYS and level != "critical":
        return raised(level), "long_episode"
    if rank <= TOP_RANK and level == "minor":
        return "major", "top_ranked"
    return level, reason


# Severity from the deviation, raised by the issue's rank and the length of its episode.
