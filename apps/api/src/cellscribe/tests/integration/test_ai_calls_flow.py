import asyncio
from decimal import Decimal
from uuid import UUID

import pytest

from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import ModelSettings, Price
from cellscribe.integrations.model_gateway.types import ModelReply
from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.service import metered_call, spend_meter
from cellscribe.modules.ai.calls.types import BudgetHeldError, BudgetStoppedError, CallRequest
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.migration_tools import new_workspace

pytestmark = pytest.mark.integration


def runtime(replies: list[ModelReply], budget: str | None = None) -> ModelRuntime:
    settings = ModelSettings(
        mode="scripted",
        primary="m",
        prices={"m": Price(input=Decimal(1000), output=Decimal(1000))},
        currency="USD",
        daily_budget=Decimal(budget) if budget else None,
    )
    return ModelRuntime(ScriptedGateway(replies, "m"), settings)


def request(prompt: str = "p", *, holdable: bool = False) -> CallRequest:
    return CallRequest("note", holdable, "packethash", "v1", "system", prompt, {"type": "object"})


def reply(text: str = "{}") -> ModelReply:
    return ModelReply(text, 1000, 0, "m", None, 5)


def two_workspaces(database: Database) -> tuple[UUID, UUID]:
    with database.admin() as admin:
        return new_workspace(admin), new_workspace(admin)


def count(database: Database, workspace: UUID, hit: bool) -> int:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT count(*) FROM ai.model_call WHERE workspace_id = %s AND cache_hit = %s", (workspace, hit)
        ).fetchone()
    assert row is not None
    return int(str(row[0]))


def test_a_call_is_recorded_and_the_same_request_is_served_from_the_cache(database: Database) -> None:
    mine, other = two_workspaces(database)

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = runtime([reply('{"a": 1}'), reply('{"b": 2}')])
            first = await metered_call(pool, gateway, mine, request())
            again = await metered_call(pool, gateway, mine, request())
            foreign = await metered_call(pool, gateway, other, request())
            assert (first.outcome, first.cost, first.cache_hit) == ("ok", Decimal(1), False)
            assert (again.output, again.cost, again.cache_hit) == ('{"a": 1}', Decimal(0), True)
            assert (foreign.output, foreign.cache_hit) == ('{"b": 2}', False)

    asyncio.run(scenario())
    assert count(database, mine, True) == 1
    assert count(database, other, True) == 0
    with database.admin() as admin:
        audits = admin.execute(
            "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'model.called'", (mine,)
        ).fetchone()
    assert audits == (2,)


def test_the_budget_holds_holdable_calls_at_100_and_stops_everything_at_120(database: Database) -> None:
    workspace, _ = two_workspaces(database)

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = runtime([reply(), reply(), reply()], budget="2")
            await metered_call(pool, gateway, workspace, request("a"))
            await metered_call(pool, gateway, workspace, request("b"))
            meter = await spend_meter(pool, gateway, workspace)
            assert (meter.spent, meter.state) == (Decimal(2), "over")
            with pytest.raises(BudgetHeldError):
                await metered_call(pool, gateway, workspace, request("c", holdable=True))
            await metered_call(pool, gateway, workspace, request("d"))
            with pytest.raises(BudgetStoppedError):
                await metered_call(pool, gateway, workspace, request("e"))

    asyncio.run(scenario())


# Database tests for the metered call: row and audit event, the cache per workspace, the budget.
