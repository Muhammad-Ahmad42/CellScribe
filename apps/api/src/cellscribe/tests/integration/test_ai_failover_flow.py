import asyncio
from decimal import Decimal
from typing import cast
from uuid import UUID, uuid4

import pytest
from sqlalchemy import text

from cellscribe.core.tenancy import open_transaction
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import ModelSettings, Price
from cellscribe.integrations.model_gateway.types import ModelCallError, ModelReply
from cellscribe.modules.ai.calls import failover
from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.service import metered_call, spend_meter
from cellscribe.modules.ai.calls.types import BudgetStoppedError, CallRequest, RateHeldError
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.migration_tools import new_workspace

pytestmark = pytest.mark.integration
PRICE = Price(input=Decimal(1000), output=Decimal(1000))


def settings_of(primary: str, secondary: str | None, **extra: object) -> ModelSettings:
    prices = {primary: PRICE, **({secondary: PRICE} if secondary else {})}
    return ModelSettings.model_validate(
        {
            "mode": "scripted",
            "primary": primary,
            "secondary": secondary,
            "prices": prices,
            "currency": "USD",
            **extra,
        }
    )


def reply(model: str) -> ModelReply:
    return ModelReply("{}", 1000, 0, model, None, 5)


def request(prompt: str, *, holdable: bool = False) -> CallRequest:
    return CallRequest("note", holdable, "h", "v1", "system", prompt, {"type": "object"})


def names() -> tuple[str, str]:
    tag = uuid4().hex[:8]
    return f"primary-{tag}", f"secondary-{tag}"


def rows_of(database: Database, workspace: UUID) -> list[tuple[str, str, bool]]:
    with database.admin() as admin:
        found = admin.execute(
            "SELECT m.model, m.outcome, (e.detail ->> 'failover')::boolean FROM ai.model_call m "
            "JOIN audit.event e ON e.target = 'ai.model_call:' || m.id::text "
            "WHERE m.workspace_id = %s ORDER BY m.created_at, m.id",
            (workspace,),
        ).fetchall()
    return [(str(a), str(b), bool(c)) for a, b, c in found]


def test_calls_switch_to_the_secondary_after_twenty_calls_with_over_five_percent_failed(
    database: Database,
) -> None:
    primary, secondary = names()
    with database.admin() as admin:
        workspace = new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            broken = ScriptedGateway([ModelCallError("http_500") for _ in range(20)], primary)
            runtime = ModelRuntime(
                broken, settings_of(primary, secondary), False, ScriptedGateway([reply(secondary)], secondary)
            )
            for index in range(20):
                assert (await metered_call(pool, runtime, workspace, request(f"p{index}"))).outcome == "error"
            async with open_transaction(pool, workspace_id=workspace, user_id=None) as session:
                seen = await failover.counts(session, broken)
            assert (seen.calls, seen.failed, seen.switched) == (20, 20, 0)
            answered = await metered_call(pool, runtime, workspace, request("after"))
            assert (answered.outcome, answered.cost) == ("ok", Decimal(1))
            async with open_transaction(pool, workspace_id=workspace, user_id=None) as session:
                assert (await failover.counts(session, broken)).switched == 1

    asyncio.run(scenario())
    rows = rows_of(database, workspace)
    assert rows[-1] == (secondary, "ok", True)
    assert {each[2] for each in rows[:-1]} == {False}


def test_a_healthy_primary_keeps_its_calls_and_a_missing_secondary_changes_nothing(
    database: Database,
) -> None:
    primary, secondary = names()
    with database.admin() as admin:
        workspace = new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = ScriptedGateway([reply(primary) for _ in range(3)], primary)
            runtime = ModelRuntime(
                gateway, settings_of(primary, secondary), False, ScriptedGateway([], secondary)
            )
            for index in range(3):
                await metered_call(pool, runtime, workspace, request(f"p{index}"))

    asyncio.run(scenario())
    assert [each[0] for each in rows_of(database, workspace)] == [primary] * 3


def test_a_provider_is_held_at_its_own_rate_whatever_the_workspace(database: Database) -> None:
    primary, _ = names()
    with database.admin() as admin:
        mine, other = new_workspace(admin), new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = ScriptedGateway([reply(primary) for _ in range(4)], primary)
            runtime = ModelRuntime(gateway, settings_of(primary, None, rate_platform=2))
            await metered_call(pool, runtime, mine, request("a"))
            await metered_call(pool, runtime, other, request("b"))
            with pytest.raises(RateHeldError):
                await metered_call(pool, runtime, mine, request("c"))
            assert len(gateway.requests) == 2

    asyncio.run(scenario())


def notify_jobs(database: Database, workspace: UUID) -> list[dict[str, object]]:
    with database.admin() as admin:
        found = admin.execute(
            "SELECT payload FROM core.job WHERE workspace_id = %s AND kind = 'notify'", (workspace,)
        ).fetchall()
    return [cast(dict[str, object], each[0]) for each in found]


def test_the_first_crossing_of_the_budget_notifies_once_and_the_meter_shows_held_jobs_and_when(
    database: Database,
) -> None:
    primary, _ = names()
    with database.admin() as admin:
        mine, other = new_workspace(admin), new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = ScriptedGateway([reply(primary) for _ in range(5)], primary)
            runtime = ModelRuntime(gateway, settings_of(primary, None, daily_budget="2"))
            await metered_call(pool, runtime, mine, request("a"))
            assert (await spend_meter(pool, runtime, mine)).passed_at is None
            await metered_call(pool, runtime, mine, request("b"))
            await metered_call(pool, runtime, mine, request("c"))
            with pytest.raises(BudgetStoppedError):
                await metered_call(pool, runtime, mine, request("d", holdable=True))

    asyncio.run(scenario())
    jobs = notify_jobs(database, mine)
    assert len(jobs) == 1
    sent = jobs[0]
    assert sent["event"] == "ai_spend_over"
    assert {"spent", "budget", "currency", "held_jobs", "passed_at", "resets_at", "day"} <= set(sent)
    assert sent["held_jobs"] == 0
    assert notify_jobs(database, other) == []


def test_the_meter_counts_jobs_held_for_the_budget_in_its_own_workspace_only(database: Database) -> None:
    primary, _ = names()
    with database.admin() as admin:
        mine, other = new_workspace(admin), new_workspace(admin)
        row = admin.execute(
            "SELECT core.insert_job(%s, %s, 'note', '{}'::jsonb, %s, NULL)", (mine, str(mine), f"held-{mine}")
        ).fetchone()
        assert row is not None
        admin.execute("UPDATE core.job SET step = 'waiting_for_budget' WHERE id = %s", (row[0],))

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = ScriptedGateway([reply(primary) for _ in range(3)], primary)
            runtime = ModelRuntime(gateway, settings_of(primary, None, daily_budget="1"))
            for workspace in (mine, other):
                await metered_call(pool, runtime, workspace, request(f"a{workspace}"))
            held = await spend_meter(pool, runtime, mine)
            assert (held.state, held.held_jobs) == ("over", 1)
            assert held.passed_at is not None
            assert (await spend_meter(pool, runtime, other)).held_jobs == 0
            async with open_transaction(pool, workspace_id=other, user_id=None) as session:
                assert await session.scalar(text("SELECT core.held_job_count()")) == 0

    asyncio.run(scenario())


# Failover, the per-provider rate, the one notify at the first crossing, held jobs and passed_at.
