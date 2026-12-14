from collections.abc import Iterator
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.agent_tools import add_message
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import Env, base, make_env, setup, with_key

pytestmark = pytest.mark.integration
INSERT_RUN = (
    "INSERT INTO agent.agent_run (id, workspace_id, message_id, thread_id, state, autonomy, versions, "
    "finished_at) VALUES (%s, %s, %s, %s, %s, 'advise', '{}', now())"
)


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("agent"))


def finished_run(database: Database, workspace: UUID, state: str) -> UUID:
    run = uuid7()
    with database.admin() as admin:
        message, thread = add_message(admin, workspace)
        admin.execute(INSERT_RUN, (run, workspace, message, thread, state))
    return run


def test_agent_settings_are_made_on_first_read_with_the_safest_rules(env: Env, database: Database) -> None:
    who = setup(database)
    answer = env.client.get(f"{base(who.workspace)}/agent-settings", headers=who.engineer)
    body = answer.json()
    assert answer.status_code == 200
    assert answer.headers["etag"] == '"1"'
    assert body["autonomy"] == "observe"
    assert {each["email_type"]: each["rule"] for each in body["release_rules"]}["complaint"] == "approve"
    assert body["withheld_actions"][0]["action"] == "edit"


def test_agent_a_closed_run_runs_again_as_a_new_attempt_and_a_sent_one_does_not(
    env: Env, database: Database
) -> None:
    who = setup(database)
    run = finished_run(database, who.workspace, "closed")
    url = f"{base(who.workspace)}/agent-runs/{run}/rerun"
    answer = env.client.post(url, headers=with_key(who.admin))
    assert answer.status_code == 202, answer.text
    assert answer.json()["attempt"] == 2
    assert answer.json()["job"]["id"].isdigit()
    sent = finished_run(database, who.workspace, "closed")
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO agent.reply (id, workspace_id, run_id, message_id, kind, state, release, sent_at) "
            "SELECT %s, workspace_id, id, message_id, 'reply', 'sent', 'after_approval', now() "
            "FROM agent.agent_run WHERE id = %s",
            (uuid7(), sent),
        )
    again = f"{base(who.workspace)}/agent-runs/{sent}/rerun"
    assert env.client.post(again, headers=with_key(who.admin)).status_code == 409


def test_agent_a_run_of_another_workspace_is_not_found(env: Env, database: Database) -> None:
    mine, other = setup(database), setup(database)
    run = finished_run(database, other.workspace, "failed")
    url = f"{base(mine.workspace)}/agent-runs/{run}/rerun"
    assert env.client.post(url, headers=with_key(mine.admin)).status_code == 404


# Route tests of the agent module: its settings, run again, and no access across workspaces.
