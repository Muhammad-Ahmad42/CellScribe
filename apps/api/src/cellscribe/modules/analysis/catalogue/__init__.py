from collections import defaultdict
from hashlib import sha1

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.catalogue import repository
from cellscribe.modules.analysis.engine.causes import SignatureView
from cellscribe.modules.analysis.engine.rules import RuleError, parse_rule


async def ensure_catalogue(session: AsyncSession) -> None:
    await repository.add_starting_rows(session)


async def signatures(session: AsyncSession) -> list[SignatureView]:
    found = []
    for identifier, family, code, name, raw in await repository.active_signatures(session):
        try:
            found.append(SignatureView(identifier, family, code, name, parse_rule(raw)))
        except RuleError:
            continue
    return found


async def causes_by_family(session: AsyncSession) -> dict[str, list[str]]:
    by_family: dict[str, list[str]] = defaultdict(list)
    for code, family in await repository.active_causes(session):
        by_family[family].append(code)
    return dict(by_family)


async def rule_set_version(session: AsyncSession) -> str:
    parts = await repository.version_parts(session)
    return "rules-" + sha1("|".join(parts).encode(), usedforsecurity=False).hexdigest()[:8]


# The catalogue's service: the starting rows, the active signatures and cause types, the rule set's version.
