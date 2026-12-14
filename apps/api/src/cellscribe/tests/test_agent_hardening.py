import asyncio
import sys
from collections.abc import Iterator
from types import ModuleType
from typing import Any, cast
from uuid import uuid4

import ormsgpack
import pytest
from langgraph.checkpoint.serde.jsonplus import JsonPlusSerializer

from cellscribe.modules.agent.graph import budget, tracing
from cellscribe.modules.agent.graph.checkpointer import TenantSaver
from cellscribe.modules.agent.types import Settings

CALLED: list[str] = []
SINGLE_ARG = 0


def _blob(module: str, name: str, argument: str) -> tuple[str, bytes]:
    inner = ormsgpack.packb((module, name, argument), option=ormsgpack.OPT_NON_STR_KEYS)
    return "msgpack", ormsgpack.packb(ormsgpack.Ext(SINGLE_ARG, inner))


@pytest.fixture
def planted() -> Iterator[ModuleType]:
    module = ModuleType("planted_checkpoint_module")
    cast(Any, module).run = CALLED.append
    sys.modules[module.__name__] = module
    CALLED.clear()
    yield module
    del sys.modules[module.__name__]


def test_the_saver_refuses_an_ext_type_for_an_unknown_module_and_calls_nothing(planted: ModuleType) -> None:
    async def build() -> TenantSaver:
        return TenantSaver(cast(Any, None), uuid4())

    saver = asyncio.run(build())
    loaded = saver.serde.loads_typed(_blob(planted.__name__, "run", "payload"))
    assert CALLED == []
    assert loaded == "payload"


def test_a_permissive_serializer_would_have_called_it(planted: ModuleType) -> None:
    loose = JsonPlusSerializer(allowed_msgpack_modules=True)
    loose.loads_typed(_blob(planted.__name__, "run", "payload"))
    assert CALLED == ["payload"]


def test_tracing_is_switched_off_for_the_agent() -> None:
    environ: dict[str, str] = {}
    tracing.switch_off(environ)
    assert environ["LANGSMITH_TRACING"] == "false"


def test_the_agent_refuses_to_start_when_tracing_is_explicitly_on() -> None:
    with pytest.raises(tracing.TracingEnabledError):
        tracing.switch_off({"LANGSMITH_TRACING": "true"})


def test_the_budgets_name_the_first_spent_limit() -> None:
    limits = Settings("advise", 70, 12, (), (), max_tokens_in=10, max_tokens_out=5, max_seconds=60)
    fresh = budget.Spent(started=100.0)
    assert budget.exceeded(limits, fresh, 110.0, "a", "b") is None
    assert budget.exceeded(limits, fresh, 161.0, "a", "b") == "budget_seconds"
    assert budget.exceeded(limits, budget.Spent(100.0, tokens_out=5), 110.0, "a", "b") == "budget_tokens_out"
    assert budget.exceeded(limits, fresh, 110.0, "x" * 80, "b") == "budget_tokens_in"


# B167 AG-1 and AG-2: the strict checkpoint serializer, tracing off, and the run budget checks.
