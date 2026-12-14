from uuid import UUID, uuid4

import pytest

from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.modules.analysis import service as analysis
from cellscribe.tests.integration.agent_tools import (
    FakeInbox,
    add_message,
    replies,
    run_agent,
    set_autonomy,
)
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace

pytestmark = pytest.mark.integration
CLASSIFIED = '{"email_type": "analysis_request", "confidence_pct": 95}'
PLAN = '{"steps": [{"tool": "rank_worst_cells", "day": "2026-11-17", "limit": 3}]}'
PRIOR_MESSAGE = (
    "INSERT INTO intake.mail_message (id, workspace_id, thread_id, mailbox_id, internet_message_id, "
    "from_addr, received_at, auth, headers, raw_key, gate, gated_at) SELECT %s, workspace_id, thread_id, "
    "mailbox_id, %s, from_addr, now(), auth, '{}', 'k', 'pass', now() FROM intake.mail_message WHERE id = %s"
)
PRIOR_RUN = (
    "INSERT INTO agent.agent_run (id, workspace_id, message_id, thread_id, state, autonomy, versions, "
    "finished_at) VALUES (%s, %s, %s, %s, 'closed', 'advise', '{}', now())"
)


async def _nothing(session: object, day: object, limit: int) -> list[analysis.WorstCell]:
    return []


@pytest.fixture(autouse=True)
def tools(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(analysis, "rank_worst_cells", _nothing)


def scene(database: Database, earlier: int) -> tuple[UUID, UUID, UUID]:
    workspace = new_workspace(database)
    with database.admin() as admin:
        message, thread = add_message(admin, workspace)
        set_autonomy(admin, workspace, "advise", ["operator.example"])
        for _ in range(earlier):
            prior = uuid4()
            admin.execute(PRIOR_MESSAGE, (prior, f"<{prior}@x>", message))
            admin.execute(PRIOR_RUN, (uuid4(), workspace, prior, thread))
    return workspace, message, thread


def fetch(database: Database, query: str, args: tuple[object, ...]) -> tuple[object, ...]:
    with database.admin() as admin:
        row = admin.execute(query, args).fetchone()
    assert row is not None
    return tuple(row)


def test_the_sixth_run_from_one_sender_in_a_day_closes_as_the_loop_guard(database: Database) -> None:
    workspace, message, thread = scene(database, 5)
    gateway = ScriptedGateway(replies(CLASSIFIED, PLAN), "m")
    assert run_agent(database, workspace, message, FakeInbox("Worst cells?", thread), gateway)
    state = "SELECT state, outcome_code FROM agent.agent_run WHERE message_id = %s"
    assert fetch(database, state, (message,)) == ("closed", "loop_guard")
    assert gateway.requests == []
    audited = "SELECT count(*) FROM audit.event WHERE action = 'agent_run.loop_guard' AND workspace_id = %s"
    assert fetch(database, audited, (workspace,)) == (1,)


def test_the_fifth_run_from_one_sender_in_a_day_still_runs(database: Database) -> None:
    workspace, message, thread = scene(database, 4)
    gateway = ScriptedGateway(replies(CLASSIFIED, PLAN), "m")
    assert run_agent(database, workspace, message, FakeInbox("Worst cells?", thread), gateway)
    state = "SELECT outcome_code FROM agent.agent_run WHERE message_id = %s"
    assert fetch(database, state, (message,)) != ("loop_guard",)
    assert len(gateway.requests) == 2


def test_a_spent_budget_stops_the_run_with_an_audit_event_and_an_announcement(database: Database) -> None:
    workspace, message, thread = scene(database, 0)
    with database.admin() as admin:
        admin.execute("UPDATE agent.setting SET max_tokens_in = 1 WHERE workspace_id = %s", (workspace,))
    gateway = ScriptedGateway(replies(CLASSIFIED, PLAN), "m")
    assert run_agent(database, workspace, message, FakeInbox("Worst cells?", thread), gateway)
    state = "SELECT state, outcome_code, id FROM agent.agent_run WHERE message_id = %s"
    found = fetch(database, state, (message,))
    assert found[:2] == ("failed", "budget_tokens_in")
    assert gateway.requests == []
    audited = "SELECT count(*) FROM audit.event WHERE actor = %s AND action = 'agent_run.stopped'"
    assert fetch(database, audited, (f"agent:{found[2]}",)) == (1,)
    announced = "SELECT count(*) FROM core.event_outbox WHERE resource_id = %s AND type = 'agent_run.updated'"
    assert fetch(database, announced, (str(found[2]),)) == (1,)


def test_a_run_that_reads_no_data_closes_with_an_audit_event_and_an_announcement(database: Database) -> None:
    workspace, message, thread = scene(database, 0)
    gateway = ScriptedGateway(replies(CLASSIFIED, PLAN), "m")
    assert run_agent(database, workspace, message, FakeInbox("Worst cells?", thread), gateway)
    state = "SELECT state, outcome_code, id FROM agent.agent_run WHERE message_id = %s"
    found = fetch(database, state, (message,))
    assert found[:2] == ("closed", "no_data")
    audited = "SELECT count(*) FROM audit.event WHERE actor = %s AND action = 'agent_run.no_data'"
    assert fetch(database, audited, (f"agent:{found[2]}",)) == (1,)
    announced = "SELECT count(*) FROM core.event_outbox WHERE resource_id = %s AND type = 'agent_run.updated'"
    assert fetch(database, announced, (str(found[2]),)) != (0,)


# B167 AG-2 and AG-3: the sender's daily cap, the run budgets and the audited no-data and stop endings.
