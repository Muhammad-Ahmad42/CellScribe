import asyncio
from decimal import Decimal
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.core.rate_limits import Rule
from cellscribe.core.tenancy import open_transaction
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import ModelSettings, Price
from cellscribe.integrations.model_gateway.types import ModelReply
from cellscribe.modules.ai.calls import limits, repository
from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.service import metered_call
from cellscribe.modules.ai.calls.types import BudgetHeldError, CallRequest, RateHeldError
from cellscribe.tests.integration.agent_tools import add_message
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.migration_tools import new_workspace

pytestmark = pytest.mark.integration


def runtime(*, production: bool = False, regions: tuple[str, ...] = ()) -> ModelRuntime:
    settings = ModelSettings(
        mode="scripted",
        primary="m",
        prices={"m": Price(input=Decimal(1000), output=Decimal(1000))},
        currency="USD",
        regions=regions,
    )
    replies = [ModelReply("{}", 1000, 0, "m", None, 5) for _ in range(6)]
    return ModelRuntime(ScriptedGateway(replies, "m"), settings, production)


def request(prompt: str = "p", agent_run_id: UUID | None = None) -> CallRequest:
    return CallRequest(
        "note", True, "hash", "v1", "system", prompt, {"type": "object"}, agent_run_id=agent_run_id
    )


def scripted(model: ModelRuntime) -> ScriptedGateway:
    assert isinstance(model.gateway, ScriptedGateway)
    return model.gateway


def test_a_workspace_is_held_at_its_call_rate_and_another_is_not(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(limits, "CALL_RULES", (Rule("model_call_minute", 2, 60),))
    with database.admin() as admin:
        mine, other = new_workspace(admin), new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = runtime()
            await metered_call(pool, gateway, mine, request("a"))
            await metered_call(pool, gateway, mine, request("b"))
            await metered_call(pool, gateway, mine, request("a"))
            with pytest.raises(RateHeldError) as held:
                await metered_call(pool, gateway, mine, request("c"))
            assert isinstance(held.value, BudgetHeldError)
            assert (await metered_call(pool, gateway, other, request("c"))).outcome == "ok"
            assert len(scripted(gateway).requests) == 3

    asyncio.run(scenario())


def test_the_output_cap_follows_the_purpose(database: Database) -> None:
    with database.admin() as admin:
        workspace = new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = runtime()
            await metered_call(pool, gateway, workspace, request("a"))
            await metered_call(
                pool, gateway, workspace, CallRequest("classify", True, "h", "v", "s", "q", {})
            )
            sent = [each.max_output_tokens for each in scripted(gateway).requests]
            assert sent == [limits.OUTPUT_CAPS["note"], limits.OUTPUT_CAPS["classify"]]

    asyncio.run(scenario())


def test_the_workspace_budget_is_read_inside_the_call(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def stored(session: object) -> tuple[Decimal | None, str | None]:
        return Decimal(1), "eu"

    monkeypatch.setattr(repository, "workspace_limits", stored)
    with database.admin() as admin:
        workspace = new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = runtime()
            await metered_call(pool, gateway, workspace, request("a"))
            with pytest.raises(BudgetHeldError):
                await metered_call(pool, gateway, workspace, request("b"))

    asyncio.run(scenario())


def test_a_job_reads_its_own_workspaces_limits_and_not_anothers(database: Database) -> None:
    with database.admin() as admin:
        budgeted = new_workspace(admin)
        plain = new_workspace(admin)
        admin.execute(
            "UPDATE core.workspace SET settings = settings || '{\"ai_daily_budget\": 5}' WHERE id = %s",
            (budgeted,),
        )

    async def limits(workspace: UUID) -> tuple[Decimal | None, str | None]:
        async with (
            sessions(database) as pool,
            open_transaction(pool, workspace_id=workspace, user_id=None) as session,
        ):
            return await repository.workspace_limits(session)

    assert asyncio.run(limits(budgeted)) == (Decimal(5), "eu")
    assert asyncio.run(limits(plain)) == (None, "eu")


@pytest.mark.parametrize(("region", "served"), [("eu", True), ("us", False), (None, False)])
def test_production_serves_only_the_gateways_regions(
    database: Database, monkeypatch: pytest.MonkeyPatch, region: str | None, served: bool
) -> None:
    async def stored(session: object) -> tuple[Decimal | None, str | None]:
        return None, region

    monkeypatch.setattr(repository, "workspace_limits", stored)
    with database.admin() as admin:
        workspace = new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            gateway = runtime(production=True, regions=("eu",))
            result = await metered_call(pool, gateway, workspace, request("a"))
            assert (result.outcome, result.error_code) == (
                ("ok", None) if served else ("error", limits.REGION_REFUSED)
            )
            assert len(scripted(gateway).requests) == (1 if served else 0)

    asyncio.run(scenario())


def test_an_agent_call_carries_the_run_and_is_audited_as_the_agent(database: Database) -> None:
    run = uuid7()
    with database.admin() as admin:
        workspace = new_workspace(admin)
        message, thread = add_message(admin, workspace)
        admin.execute(
            "INSERT INTO agent.agent_run (id, workspace_id, message_id, thread_id, state, autonomy, "
            "versions, finished_at) VALUES (%s, %s, %s, %s, 'closed', 'advise', '{}', now())",
            (run, workspace, message, thread),
        )

    async def scenario() -> None:
        async with sessions(database) as pool:
            await metered_call(pool, runtime(), workspace, request("a", agent_run_id=run))
            await metered_call(pool, runtime(), workspace, request("b"))

    asyncio.run(scenario())
    with database.admin() as admin:
        stamped = admin.execute(
            "SELECT agent_run_id FROM ai.model_call WHERE workspace_id = %s ORDER BY created_at", (workspace,)
        ).fetchall()
        actors = admin.execute(
            "SELECT actor FROM audit.event WHERE workspace_id = %s AND action = 'model.called' ORDER BY seq",
            (workspace,),
        ).fetchall()
    assert [row[0] for row in stamped] == [UUID(str(run)), None]
    assert [row[0] for row in actors] == [f"agent:{run}", "system"]


# Database tests for the call limits: rate, output cap, stored budget, region and the agent run.
