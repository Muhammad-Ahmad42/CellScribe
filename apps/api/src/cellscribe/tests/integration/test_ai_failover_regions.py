import asyncio
from decimal import Decimal
from uuid import uuid4

import pytest

from cellscribe.core.tenancy import open_transaction
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import ModelSettings, Price
from cellscribe.integrations.model_gateway.types import ModelCallError, ModelReply
from cellscribe.modules.ai.calls import failover, repository
from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.service import metered_call
from cellscribe.modules.ai.calls.types import CallRequest, RateHeldError
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.migration_tools import new_workspace

pytestmark = pytest.mark.integration
PRICE = Price(input=Decimal(1000), output=Decimal(1000))


def settings_of(primary: str, secondary: str, secondary_regions: tuple[str, ...]) -> ModelSettings:
    return ModelSettings(
        mode="scripted",
        primary=primary,
        secondary=secondary,
        prices={primary: PRICE, secondary: PRICE},
        currency="USD",
        regions=("eu", "us"),
        secondary_regions=secondary_regions,
        secondary_training_excluded=True,
    )


def reply(model: str) -> ModelReply:
    return ModelReply("{}", 1000, 0, model, None, 5)


def request(prompt: str) -> CallRequest:
    return CallRequest("note", True, "h", "v1", "system", prompt, {"type": "object"})


def names() -> tuple[str, str]:
    tag = uuid4().hex[:8]
    return f"primary-{tag}", f"secondary-{tag}"


def pin_region(monkeypatch: pytest.MonkeyPatch, region: str) -> None:
    async def stored(session: object) -> tuple[Decimal | None, str | None]:
        return None, region

    monkeypatch.setattr(repository, "workspace_limits", stored)


def test_the_secondary_takes_over_only_for_a_region_it_serves_and_otherwise_the_call_is_held(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    primary, secondary = names()
    pin_region(monkeypatch, "us")
    with database.admin() as admin:
        workspace = new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            broken = ScriptedGateway([ModelCallError("http_500") for _ in range(20)], primary)
            backup = ScriptedGateway([reply(secondary)], secondary)
            runtime = ModelRuntime(broken, settings_of(primary, secondary, ("eu",)), True, backup)
            for index in range(20):
                await metered_call(pool, runtime, workspace, request(f"p{index}"))
            with pytest.raises(RateHeldError):
                await metered_call(pool, runtime, workspace, request("after"))
            assert backup.requests == []
            pin_region(monkeypatch, "eu")
            assert (await metered_call(pool, runtime, workspace, request("eu"))).outcome == "ok"
            assert len(backup.requests) == 1

    asyncio.run(scenario())


def test_client_errors_do_not_count_towards_the_health_of_the_provider(database: Database) -> None:
    primary, secondary = names()
    with database.admin() as admin:
        workspace = new_workspace(admin)

    async def scenario() -> None:
        async with sessions(database) as pool:
            codes = ["http_400", "http_413", "http_429", "empty_reply"] * 5
            gateway = ScriptedGateway([ModelCallError(code) for code in codes], primary)
            runtime = ModelRuntime(
                gateway, settings_of(primary, secondary, ("eu",)), False, ScriptedGateway([], secondary)
            )
            for index in range(20):
                assert (await metered_call(pool, runtime, workspace, request(f"p{index}"))).outcome == "error"
            async with open_transaction(pool, workspace_id=workspace, user_id=None) as session:
                seen = await failover.counts(session, gateway)
            assert (seen.calls, seen.failed) == (0, 0)

    asyncio.run(scenario())


# Database tests for failover by region and for which failures count as unhealthy.
