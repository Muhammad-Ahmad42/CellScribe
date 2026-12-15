from collections.abc import Iterator

import pytest

from cellscribe.modules.analysis import service as analysis
from cellscribe.tests.integration.agent_reply_tools import row
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.p40_complaint_tools import Waiting, decide_as, name_approver, waiting_reply
from cellscribe.tests.integration.quarantine_tools import Env, make_env
from cellscribe.tests.integration.test_agent_complaints import _explained

pytestmark = pytest.mark.integration


@pytest.fixture(autouse=True)
def explained(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(analysis, "explain_cell", _explained)


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("p40"))


def state(database: Database, wait: Waiting) -> str:
    found = row(database, "SELECT status FROM workflow.approval WHERE id = %s", (wait.approval,))
    return str(found[0])


def test_p40_the_named_care_agent_may_approve_a_complaint_reply(env: Env, database: Database) -> None:
    wait = waiting_reply(env, database)
    name_approver(database, wait.scene, wait.owner_id)
    done = decide_as(env, wait, wait.owner)
    assert done.status_code == 200, done.text
    assert state(database, wait) == "decided"


def test_p40_a_manager_is_refused_with_assigned_elsewhere_when_a_care_agent_is_named(
    env: Env, database: Database
) -> None:
    wait = waiting_reply(env, database)
    name_approver(database, wait.scene, wait.owner_id)
    refused = decide_as(env, wait, wait.scene.manager)
    assert refused.status_code == 403
    assert refused.json()["type"] == "/problems/assigned-elsewhere"
    assert state(database, wait) == "pending"


def test_e7_q4_another_care_agent_gets_404_for_a_complaint_not_assigned_to_them(
    env: Env, database: Database
) -> None:
    wait = waiting_reply(env, database)
    name_approver(database, wait.scene, wait.owner_id)
    refused = decide_as(env, wait, wait.other)
    assert refused.status_code == 404
    assert state(database, wait) == "pending"


def test_e7_q4_a_care_agent_lists_only_their_assigned_complaint_replies(env: Env, database: Database) -> None:
    wait = waiting_reply(env, database)
    url = f"{wait.scene.base}/approvals"
    mine = env.client.get(url, params={"view": "waiting_for_you"}, headers=wait.owner).json()["data"]
    elsewhere = env.client.get(url, params={"view": "waiting_for_others"}, headers=wait.owner).json()["data"]
    seen = [each["id"] for each in mine + elsewhere]
    assert seen == [wait.approval]
    assert env.client.get(url, params={"view": "waiting_for_you"}, headers=wait.other).json()["data"] == []
    counted = env.client.get(f"{url}/summary", headers=wait.other).json()
    assert (counted["waiting_for_you"], counted["waiting_for_others"]) == (0, 0)


def test_p40_with_no_care_agent_named_a_manager_may_approve(env: Env, database: Database) -> None:
    wait = waiting_reply(env, database)
    done = decide_as(env, wait, wait.scene.manager)
    assert done.status_code == 200, done.text
    assert state(database, wait) == "decided"


def test_p40_with_no_care_agent_named_a_care_agent_is_refused_with_assigned_elsewhere(
    env: Env, database: Database
) -> None:
    wait = waiting_reply(env, database)
    refused = decide_as(env, wait, wait.owner)
    assert refused.status_code == 403
    assert refused.json()["type"] == "/problems/assigned-elsewhere"
    assert state(database, wait) == "pending"


# P40 over HTTP: the named care agent approves, others are refused, a manager covers when none is named.
