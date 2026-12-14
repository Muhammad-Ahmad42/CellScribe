from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.intake.detect import MEDIA_TYPES

SIZE_CHOICES = (5_000_000, 10_000_000, 25_000_000, 50_000_000)
DEFAULT_MAX_BYTES = 25_000_000
RULE_KINDS = ("xlsx", "csv", "zip")
RULE_ROWS = text(
    "SELECT media_type, allowed, max_bytes FROM intake.file_rule "
    "WHERE workspace_id = core.current_workspace()"
)
RULE_VERSION = text("SELECT version FROM intake.file_rule_set WHERE workspace_id = core.current_workspace()")


@dataclass(frozen=True)
class EffectiveRule:
    media_type: str
    allowed: bool
    max_bytes: int


def default_rules() -> tuple[EffectiveRule, ...]:
    return tuple(EffectiveRule(MEDIA_TYPES[kind], True, DEFAULT_MAX_BYTES) for kind in RULE_KINDS)


async def effective_rules(session: AsyncSession) -> tuple[EffectiveRule, ...]:
    stored = {row.media_type: row for row in (await session.execute(RULE_ROWS)).all()}
    found = []
    for rule in default_rules():
        row = stored.get(rule.media_type)
        found.append(rule if row is None else EffectiveRule(rule.media_type, row.allowed, int(row.max_bytes)))
    return tuple(found)


async def rule_set_version(session: AsyncSession) -> int:
    found = await session.scalar(RULE_VERSION)
    return int(found) if found is not None else 1


# The current workspace's attachment rules, XLSX, CSV and ZIP at 25 MB unless set, and the set's version.
