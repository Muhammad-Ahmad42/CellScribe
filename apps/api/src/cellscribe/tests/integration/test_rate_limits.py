import asyncio
from uuid import uuid4

import pytest

from cellscribe.core.rate_limits import Rule, Verdict, bucket, take
from cellscribe.tests.integration.harness import Database, sessions

pytestmark = pytest.mark.integration

WINDOW = 86400
SUBJECT = "someone@example.com"


def _rule(limit: int) -> Rule:
    return Rule(f"t{uuid4().hex[:12]}", limit, WINDOW)


async def _take(database: Database, rule: Rule, subject: str = SUBJECT) -> Verdict:
    async with sessions(database) as pool, pool.begin() as session:
        return await take(session, rule, subject)


def _stored(database: Database, rule: Rule) -> list[tuple[object, ...]]:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT bucket, count FROM core.rate_limit WHERE bucket LIKE %s", (f"{rule.scope}:%",)
        ).fetchall()
    return [tuple(row) for row in rows]


def test_under_the_limit_it_allows(database: Database) -> None:
    rule = _rule(3)
    for _ in range(3):
        assert asyncio.run(_take(database, rule)) == Verdict(allowed=True, retry_after=0)
    assert _stored(database, rule) == [(bucket(rule, SUBJECT), 3)]


def test_at_the_limit_it_refuses_with_a_wait_inside_the_window(database: Database) -> None:
    rule = _rule(2)
    for _ in range(2):
        assert asyncio.run(_take(database, rule)).allowed
    refused = asyncio.run(_take(database, rule))
    assert not refused.allowed
    assert 1 <= refused.retry_after <= WINDOW


def test_a_refused_take_does_not_raise_the_stored_count(database: Database) -> None:
    rule = _rule(2)
    for _ in range(6):
        asyncio.run(_take(database, rule))
    assert _stored(database, rule) == [(bucket(rule, SUBJECT), 2)]


def test_the_stored_bucket_never_holds_the_subject(database: Database) -> None:
    rule = _rule(2)
    asyncio.run(_take(database, rule))
    stored = _stored(database, rule)
    assert len(stored) == 1
    assert SUBJECT not in str(stored[0][0])
    assert "example" not in str(stored[0][0])


def test_each_subject_has_its_own_count(database: Database) -> None:
    rule = _rule(1)
    assert asyncio.run(_take(database, rule, "one@example.com")).allowed
    assert asyncio.run(_take(database, rule, "two@example.com")).allowed
    assert not asyncio.run(_take(database, rule, "one@example.com")).allowed


def test_twenty_concurrent_takes_on_one_bucket_allow_exactly_the_limit(database: Database) -> None:
    rule = _rule(5)

    async def burst() -> list[Verdict]:
        return list(await asyncio.gather(*(_take(database, rule) for _ in range(20))))

    verdicts = asyncio.run(burst())
    assert sum(v.allowed for v in verdicts) == 5
    assert all(1 <= v.retry_after <= WINDOW for v in verdicts if not v.allowed)
    assert _stored(database, rule) == [(bucket(rule, SUBJECT), 5)]


# Fixed-window rate limits: allowance, refusal with a wait, one winner count under a race, no subject stored.
