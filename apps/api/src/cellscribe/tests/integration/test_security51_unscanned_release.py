from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import (
    Env,
    FileSpec,
    Spec,
    base,
    count,
    held,
    make_env,
    with_key,
)

pytestmark = pytest.mark.integration
AGENT_JOBS = "SELECT count(*) FROM core.job WHERE workspace_id = %s AND kind = 'agent'"


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("unscanned"))


def test_a_mime_limit_hold_with_nothing_scanned_cannot_be_released(env: Env, database: Database) -> None:
    who, found = held(env, database, Spec(reasons=("archive_limits",)))
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    shown = env.client.get(url, headers=who.admin).json()
    assert "release" not in shown["allowed_actions"]
    answer = env.client.post(f"{url}/release", headers=with_key(who.admin))
    assert answer.status_code == 409
    assert count(database, AGENT_JOBS, who.workspace) == 0


def test_a_hold_with_a_not_checked_attachment_cannot_be_released(env: Env, database: Database) -> None:
    files = (FileSpec(verdict="not_checked", scan="not_scanned"),)
    who, found = held(env, database, Spec(reasons=("scan_unavailable",), files=files))
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    answer = env.client.post(f"{url}/release", headers=with_key(who.admin))
    assert answer.status_code == 409
    assert count(database, AGENT_JOBS, who.workspace) == 0


# Security finding: held mail whose parts were never scanned must not be released to the agent.
