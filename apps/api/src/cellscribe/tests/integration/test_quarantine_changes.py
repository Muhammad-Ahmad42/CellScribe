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
    hold_message,
    make_env,
    scalar,
    setup,
    with_key,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("changes"))


def test_a_release_records_the_person_queues_the_run_and_audits(env: Env, database: Database) -> None:
    who, found = held(env, database)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}/release"
    answer = env.client.post(url, headers=with_key(who.admin))
    body = answer.json()
    assert answer.status_code == 202
    assert body["email_id"] == str(found.message_id)
    assert body["released_by"]["name"] == "Person"
    assert body["job"]["id"].isdigit()
    jobs = (
        "SELECT payload ->> 'message_id', dedupe_key FROM core.job WHERE workspace_id = %s AND kind = 'agent'"
    )
    with database.admin() as admin:
        row = admin.execute(jobs, (who.workspace,)).fetchall()
    assert [tuple(item) for item in row] == [
        (str(found.message_id), f"{who.workspace}:agent:{found.message_id}")
    ]
    audit = "SELECT detail FROM audit.event WHERE workspace_id = %s AND action = 'quarantine.released'"
    with database.admin() as admin:
        detail = admin.execute(audit, (who.workspace,)).fetchone()
    assert detail is not None
    assert detail[0] == {
        "message_id": str(found.message_id),
        "reasons": ["sender_not_allowed"],
    }
    events = "SELECT count(*) FROM core.event_outbox WHERE workspace_id = %s AND type = 'quarantine.changed'"
    assert count(database, events, who.workspace) == 1
    shown = env.client.get(f"{base(who.workspace)}/quarantine/{found.message_id}", headers=who.admin).json()
    assert shown["status"] == "released"
    assert shown["allowed_actions"] == []
    assert shown["released_by"]["name"] == "Person"
    page = env.client.get(f"{base(who.workspace)}/quarantine", headers=who.admin).json()
    assert page["total"] == 0


def test_a_second_release_is_a_409_and_a_repeat_with_the_same_key_replays(
    env: Env, database: Database
) -> None:
    who, found = held(env, database)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}/release"
    keyed = with_key(who.admin)
    first = env.client.post(url, headers=keyed)
    again = env.client.post(url, headers=keyed)
    assert (first.status_code, again.status_code) == (202, 202)
    assert again.headers["Idempotent-Replayed"] == "true"
    assert again.json() == first.json()
    second = env.client.post(url, headers=with_key(who.admin))
    assert second.status_code == 409
    assert second.json()["type"] == "/problems/quarantine-already-handled"
    assert "already released this email" in second.json()["detail"]
    jobs = "SELECT count(*) FROM core.job WHERE workspace_id = %s AND kind = 'agent'"
    assert count(database, jobs, who.workspace) == 1


def test_two_releases_at_once_give_one_success_and_one_409(env: Env, database: Database) -> None:
    who, found = held(env, database)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}/release"

    def press(_: int) -> int:
        return env.client.post(url, headers=with_key(who.admin)).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        codes = sorted(pool.map(press, range(2)))
    assert codes == [202, 409]
    jobs = "SELECT count(*) FROM core.job WHERE workspace_id = %s AND kind = 'agent'"
    assert count(database, jobs, who.workspace) == 1


def test_an_infected_email_is_never_released(env: Env, database: Database) -> None:
    spec = Spec(
        reasons=("infected",), files=(FileSpec(verdict="infected", scan="infected", threat="Eicar-Test"),)
    )
    who, found = held(env, database, spec)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}/release"
    answer = env.client.post(url, headers=with_key(who.admin))
    assert answer.status_code == 409
    assert answer.json()["type"] == "/problems/quarantine-infected"
    query = "SELECT released_at FROM intake.hold WHERE id = %s"
    assert scalar(database, query, found.hold_id) is None
    assert (
        count(
            database,
            "SELECT count(*) FROM core.job WHERE workspace_id = %s AND kind = 'agent'",
            who.workspace,
        )
        == 0
    )


def test_release_and_delete_need_their_capabilities(env: Env, database: Database) -> None:
    who, found = held(env, database)
    path = f"{base(who.workspace)}/quarantine/{found.message_id}"
    assert env.client.post(f"{path}/release", headers=with_key(who.engineer)).status_code == 403
    assert env.client.delete(path, headers=with_key(who.engineer)).status_code == 403
    assert env.client.post(f"{path}/allow-sender", headers=with_key(who.engineer)).status_code == 403
    assert env.client.post(f"{path}/release").status_code == 401


def test_a_sorting_hold_released_queues_its_own_run(env: Env, database: Database) -> None:
    who, found = held(env, database, Spec(stage="sorting", reasons=("unknown_type",)))
    answer = env.client.post(
        f"{base(who.workspace)}/quarantine/{found.message_id}/release", headers=with_key(who.admin)
    )
    assert answer.status_code == 202
    assert answer.json()["job"]["id"].isdigit()


def test_delete_removes_the_objects_and_keeps_the_rows_and_the_audit(env: Env, database: Database) -> None:
    who, found = held(env, database, Spec(files=(FileSpec(), FileSpec(name="b.csv"))))
    assert exists(env, found.raw.value)
    assert all(exists(env, key.value) for key in found.stored)
    path = f"{base(who.workspace)}/quarantine/{found.message_id}"
    answer = env.client.delete(path, headers=with_key(who.admin))
    assert answer.status_code == 204
    assert answer.content == b""
    assert not exists(env, found.raw.value)
    assert not any(exists(env, key.value) for key in found.stored)
    keys = "SELECT count(*) FROM intake.attachment WHERE message_id = %s AND object_key IS NOT NULL"
    assert count(database, keys, found.message_id) == 0
    assert (
        count(database, "SELECT count(*) FROM intake.attachment WHERE message_id = %s", found.message_id) == 2
    )
    assert count(database, "SELECT count(*) FROM intake.mail_message WHERE id = %s", found.message_id) == 1
    assert (
        scalar(database, "SELECT deleted_at IS NOT NULL FROM intake.hold WHERE id = %s", found.hold_id)
        is True
    )
    audit = "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'quarantine.deleted'"
    assert count(database, audit, who.workspace) == 1
    assert env.client.get(path, headers=who.admin).status_code == 404
    again = env.client.delete(path, headers=with_key(who.admin))
    assert again.status_code == 409
    assert "already deleted" in again.json()["detail"]


def test_a_hold_of_another_workspace_is_not_found_for_every_change(env: Env, database: Database) -> None:
    mine, other = setup(database), setup(database)
    with database.admin() as admin:
        theirs = hold_message(admin, env.root, other.workspace)
    path = f"{base(mine.workspace)}/quarantine/{theirs.message_id}"
    assert env.client.post(f"{path}/release", headers=with_key(mine.admin)).status_code == 404
    assert env.client.delete(path, headers=with_key(mine.admin)).status_code == 404
    assert env.client.post(f"{path}/allow-sender", headers=with_key(mine.admin)).status_code == 404
    assert env.client.get(path, headers=mine.admin).status_code == 404
    assert exists(env, theirs.raw.value)


# F7's changes against a real database: the release race, infected mail, delete, allow-sender, isolation.
