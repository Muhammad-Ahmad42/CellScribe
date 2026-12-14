import asyncio

import pytest
from sqlalchemy import text

from cellscribe.core.etags import VERSION_GUARD, parse_if_match
from cellscribe.tests.integration.harness import Database, sessions

pytestmark = pytest.mark.integration

ROWS = "SELECT version FROM (VALUES (3), (2147483647)) AS t (version) WHERE "
PROBE = text("".join((ROWS, VERSION_GUARD)))


async def _matched(database: Database, tag: str) -> list[int]:
    async with sessions(database, "cs_app") as pool, pool() as session:
        found = await session.scalars(PROBE, {"allowed": parse_if_match(tag).allowed()})
        return sorted(int(value) for value in found)


@pytest.mark.parametrize(
    ("tag", "matched"),
    [
        ('"3"', [3]),
        ('"2147483647"', [2147483647]),
        ('"2147483648"', []),
        ('"999999999999999999"', []),
        ('"999999999999999999", "3"', [3]),
        ("*", [3, 2147483647]),
    ],
)
def test_a_tag_above_the_integer_range_matches_nothing(
    database: Database, tag: str, matched: list[int]
) -> None:
    assert asyncio.run(_matched(database, tag)) == matched


# L5: an If-Match tag above the database integer range is a tag that matches nothing, never a 500.
