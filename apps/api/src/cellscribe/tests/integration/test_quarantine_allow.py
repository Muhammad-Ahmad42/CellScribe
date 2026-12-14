from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import (
    FAILING,
    Env,
    Spec,
    base,
    count,
    held,
    hold_message,
    make_env,
    scalar,
    with_key,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("allow"))


def test_allow_sender_adds_the_exact_address_only(env: Env, database: Database) -> None:
    who, found = held(env, database, Spec(from_addr="billing@sender.example"))
    path = f"{base(who.workspace)}/quarantine/{found.message_id}/allow-sender"
    answer = env.client.post(path, headers=with_key(who.admin))
    body = answer.json()
    assert answer.status_code == 201
    assert body["pattern"] == "billing@sender.example"
    assert set(body) == {"id", "pattern", "added_by", "added_at"}
    kind = "SELECT kind FROM intake.sender_allowlist WHERE workspace_id = %s"
    assert scalar(database, kind, who.workspace) == "address"
    with database.admin() as admin:
        more = hold_message(admin, env.root, who.workspace, Spec(from_addr="billing@sender.example"))
    seen = env.client.get(f"{base(who.workspace)}/quarantine/{more.message_id}", headers=who.admin).json()
    assert seen["sender_allowed"] is True
    assert "allow_sender" not in seen["allowed_actions"]
    again = env.client.post(
        f"{base(who.workspace)}/quarantine/{more.message_id}/allow-sender", headers=with_key(who.admin)
    )
    assert again.status_code == 200
    assert again.json()["id"] == body["id"]
    action = "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'allowlist.sender_added'"
    assert count(database, action, who.workspace) == 1


def test_allow_sender_refuses_an_unauthenticated_sender_and_a_missing_address(
    env: Env, database: Database
) -> None:
    failed = Spec(reasons=("authentication_failed",), auth=FAILING)
    unchecked = Spec(auth="")
    several = Spec(from_addr="")
    for spec in (failed, unchecked, several):
        who, found = held(env, database, spec)
        path = f"{base(who.workspace)}/quarantine/{found.message_id}/allow-sender"
        answer = env.client.post(path, headers=with_key(who.admin))
        assert answer.status_code == 409
        assert answer.json()["type"] == "/problems/sender-not-authenticated"
        assert (
            count(
                database,
                "SELECT count(*) FROM intake.sender_allowlist WHERE workspace_id = %s",
                who.workspace,
            )
            == 0
        )


def test_a_released_hold_cannot_have_its_sender_allowed(env: Env, database: Database) -> None:
    who, found = held(env, database)
    path = f"{base(who.workspace)}/quarantine/{found.message_id}"
    assert env.client.post(f"{path}/release", headers=with_key(who.admin)).status_code == 202
    answer = env.client.post(f"{path}/allow-sender", headers=with_key(who.admin))
    assert answer.status_code == 409
    assert answer.json()["type"] == "/problems/quarantine-already-handled"


# F7's allow-sender against a real database: the exact address, refusals, repeats.
