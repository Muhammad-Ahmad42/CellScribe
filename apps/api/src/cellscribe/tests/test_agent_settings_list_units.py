import asyncio
from typing import Any, cast
from uuid import UUID, uuid4

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import ProblemError
from cellscribe.modules.agent import settings_update
from cellscribe.modules.agent.schemas import AgentSettingsUpdate
from cellscribe.modules.delivery.outside import agent_mail

OPTION = uuid4()


class Session:
    def __init__(self) -> None:
        self.runs: list[dict[str, Any]] = []

    async def execute(self, statement: object, values: dict[str, Any]) -> None:
        self.runs.append(values)


def save(session: Session, change: AgentSettingsUpdate) -> None:
    asyncio.run(settings_update.set_list(cast(AsyncSession, session), change))


@pytest.fixture(autouse=True)
def options(monkeypatch: pytest.MonkeyPatch) -> None:
    async def found(session: object) -> list[tuple[UUID, str]]:
        return [(OPTION, "Optimisation team")]

    monkeypatch.setattr(agent_mail, "approved_internal_lists", found)


def test_a_list_outside_the_options_is_refused_on_its_field() -> None:
    session = Session()
    with pytest.raises(ProblemError) as caught:
        save(session, AgentSettingsUpdate(kpi_report_list_id=uuid4()))
    assert (caught.value.errors or [])[0].pointer == "/kpi_report_list_id"
    assert session.runs == []


def test_an_option_is_saved_and_null_clears_it() -> None:
    session = Session()
    save(session, AgentSettingsUpdate(kpi_report_list_id=OPTION))
    save(session, AgentSettingsUpdate(kpi_report_list_id=None))
    assert session.runs == [{"list": OPTION}, {"list": None}]


def test_an_update_without_the_field_leaves_the_list_alone() -> None:
    session = Session()
    save(session, AgentSettingsUpdate(confidence_floor_pct=75))
    assert session.runs == []


# Unit tests for the daily list's rules: options only, null clears, an absent field changes nothing.
