from collections.abc import Iterator
from uuid import UUID, uuid4

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import Env, base, make_env, setup

pytestmark = pytest.mark.integration
LIST = (
    "INSERT INTO delivery.recipient_list (id, workspace_id, name, kind, status) VALUES (%s, %s, %s, %s, %s)"
)


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("agent-list"))


def add_list(database: Database, workspace: UUID, kind: str, status: str) -> UUID:
    found = uuid7()
    with database.admin() as admin:
        admin.execute(LIST, (found, workspace, f"List {found}", kind, status))
    return found


def patch(env: Env, workspace: UUID, headers: dict[str, str], body: dict[str, object], version: int) -> int:
    sent = {**headers, "If-Match": f'"{version}"', "Idempotency-Key": str(uuid4())}
    return env.client.patch(f"{base(workspace)}/agent-settings", json=body, headers=sent).status_code


def test_the_daily_list_is_set_from_the_options_and_cleared_with_null(env: Env, database: Database) -> None:
    who = setup(database)
    good = add_list(database, who.workspace, "internal", "approved")
    add_list(database, who.workspace, "external", "approved")
    waiting = add_list(database, who.workspace, "internal", "waiting_for_approval")
    url = f"{base(who.workspace)}/agent-settings"
    options = env.client.get(url, headers=who.engineer).json()["list_options"]
    assert [each["id"] for each in options] == [str(good)]
    assert patch(env, who.workspace, who.admin, {"kpi_report_list_id": str(waiting)}, 1) == 422
    assert patch(env, who.workspace, who.admin, {"kpi_report_list_id": str(good)}, 1) == 200
    shown = env.client.get(url, headers=who.engineer).json()
    assert shown["kpi_report_list"]["id"] == str(good)
    assert patch(env, who.workspace, who.admin, {"kpi_report_list_id": None}, 2) == 200
    assert env.client.get(url, headers=who.engineer).json()["kpi_report_list"] is None


# Integration tests for J10's daily list: only approved internal lists are accepted; null clears it.
