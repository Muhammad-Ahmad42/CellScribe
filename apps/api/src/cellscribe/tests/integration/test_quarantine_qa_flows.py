from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor

import pytest

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import (
    Env,
    FileSpec,
    Spec,
    base,
    count,
    exists,
    held,
    make_env,
    scalar,
    with_key,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("qaflows"))


def test_f7_two_simultaneous_releases_with_different_keys_give_one_202_and_one_409(
    env: Env, database: Database
) -> None:
    who, found = held(env, database)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}/release"
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(env.client.post, url, headers=with_key(who.admin)) for _ in range(2)]
        codes = sorted(item.result().status_code for item in futures)
    assert codes == [202, 409]
    jobs = "SELECT count(*) FROM core.job WHERE workspace_id = %s AND kind = 'agent'"
    assert count(database, jobs, who.workspace) == 1


def test_f7_the_same_key_twice_replays_the_first_answer(env: Env, database: Database) -> None:
    who, found = held(env, database)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}/release"
    headers = with_key(who.admin)
    first = env.client.post(url, headers=headers)
    second = env.client.post(url, headers=headers)
    assert (first.status_code, second.status_code) == (202, 202)
    assert second.json() == first.json()
    assert second.headers.get("Idempotent-Replayed") == "true"


def test_f7_a_release_without_an_idempotency_key_is_refused_and_changes_nothing(
    env: Env, database: Database
) -> None:
    who, found = held(env, database)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}/release"
    answer = env.client.post(url, headers=who.admin)
    assert answer.status_code in (400, 422)
    released = "SELECT released_at FROM intake.hold WHERE message_id = %s"
    assert scalar(database, released, found.message_id) is None


@pytest.mark.parametrize(
    "spec",
    [
        Spec(reasons=("infected",)),
        Spec(files=(FileSpec(verdict="infected", scan="infected", threat="Eicar"),)),
        Spec(files=(FileSpec(verdict="allowed", scan="infected"),)),
        Spec(files=(FileSpec(), FileSpec(name="b.csv", verdict="infected", threat="X"))),
    ],
)
def test_f7_an_infected_message_answers_409_and_is_never_released(
    env: Env, database: Database, spec: Spec
) -> None:
    who, found = held(env, database, spec)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    answer = env.client.post(f"{url}/release", headers=with_key(who.admin))
    assert answer.status_code == 409
    assert answer.json()["type"] == "/problems/quarantine-infected"
    assert (
        scalar(database, "SELECT released_at FROM intake.hold WHERE message_id = %s", found.message_id)
        is None
    )
    jobs = "SELECT count(*) FROM core.job WHERE workspace_id = %s AND kind = 'agent'"
    assert count(database, jobs, who.workspace) == 0
    shown = env.client.get(url, headers=who.admin).json()
    assert "release" not in shown["allowed_actions"]
    assert [item["code"] for item in shown["withheld_actions"] if item["action"] == "release"] == [
        "infected_attachment"
    ]


def test_f7_an_infected_message_can_still_be_deleted_with_its_objects(env: Env, database: Database) -> None:
    spec = Spec(files=(FileSpec(verdict="infected", scan="infected", threat="Eicar"),))
    who, found = held(env, database, spec)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    assert env.client.delete(url, headers=with_key(who.admin)).status_code == 204
    assert not exists(env, found.raw.value)
    assert all(not exists(env, key.value) for key in found.stored)


def test_f7_delete_removes_every_object_and_keeps_the_rows_and_the_audit(
    env: Env, database: Database
) -> None:
    spec = Spec(files=(FileSpec(), FileSpec(name="b.csv")))
    who, found = held(env, database, spec)
    assert exists(env, found.raw.value)
    assert all(exists(env, key.value) for key in found.stored)
    answer = env.client.delete(
        f"{base(who.workspace)}/quarantine/{found.message_id}", headers=with_key(who.admin)
    )
    assert answer.status_code == 204
    assert answer.content == b""
    assert not exists(env, found.raw.value)
    assert all(not exists(env, key.value) for key in found.stored)
    rows = "SELECT count(*) FROM intake.attachment WHERE message_id = %s AND object_key IS NULL"
    assert count(database, rows, found.message_id) == 2
    assert count(database, "SELECT count(*) FROM intake.mail_message WHERE id = %s", found.message_id) == 1
    assert (
        count(
            database,
            "SELECT count(*) FROM intake.hold WHERE message_id = %s AND deleted_at IS NOT NULL",
            found.message_id,
        )
        == 1
    )
    audit = "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'quarantine.deleted'"
    assert count(database, audit, who.workspace) == 1
    events = "SELECT count(*) FROM core.event_outbox WHERE workspace_id = %s AND type = 'quarantine.changed'"
    assert count(database, events, who.workspace) == 1


def test_f7_a_deleted_or_released_hold_answers_409_to_a_second_change(env: Env, database: Database) -> None:
    who, found = held(env, database)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    assert env.client.delete(url, headers=with_key(who.admin)).status_code == 204
    for answer in (
        env.client.delete(url, headers=with_key(who.admin)),
        env.client.post(f"{url}/release", headers=with_key(who.admin)),
    ):
        assert answer.status_code == 409
        assert answer.json()["type"] == "/problems/quarantine-already-handled"
    other, again = held(env, database)
    path = f"{base(other.workspace)}/quarantine/{again.message_id}"
    assert env.client.post(f"{path}/release", headers=with_key(other.admin)).status_code == 202
    assert env.client.delete(path, headers=with_key(other.admin)).status_code == 409
    assert exists(env, again.raw.value)


def test_f7_delete_never_removes_an_object_outside_the_callers_workspace(
    env: Env, database: Database
) -> None:
    who, found = held(env, database, Spec(files=(FileSpec(),)))
    victim, other = held(env, database, Spec(files=(FileSpec(),)))
    stolen = other.stored[0].value
    update = "UPDATE intake.attachment SET object_key = %s WHERE message_id = %s"
    with database.admin() as admin:
        admin.execute(update, (stolen, found.message_id))
    answer = env.client.delete(
        f"{base(who.workspace)}/quarantine/{found.message_id}", headers=with_key(who.admin)
    )
    assert answer.status_code == 204
    assert exists(env, stolen)
    assert victim.workspace != who.workspace


# QA flows for F7: the release race, infected holds, delete and its objects, and allow-sender's cross-checks.
