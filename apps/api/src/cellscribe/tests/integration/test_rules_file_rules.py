import asyncio
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from uuid import UUID

import httpx2
import pytest

from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.intake.effective_rules import effective_rules
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.quarantine_tools import Env, base, make_env, setup, with_key

pytestmark = pytest.mark.integration
CSV = "text/csv"
ZIP = "application/zip"


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("rules"))


def put(
    env: Env, headers: dict[str, str], workspace: UUID, rules: list[dict[str, object]], match: str | None
) -> httpx2.Response:
    sent = with_key(headers)
    if match is not None:
        sent["If-Match"] = match
    return env.client.put(f"{base(workspace)}/file-rules", json={"rules": rules}, headers=sent)


def csv(allowed: bool = True, size: int = 10_000_000) -> list[dict[str, object]]:
    return [{"media_type": CSV, "allowed": allowed, "max_bytes": size}]


def test_the_defaults_are_version_one_with_the_fixed_archive_limits(env: Env, database: Database) -> None:
    who = setup(database)
    answer = env.client.get(f"{base(who.workspace)}/file-rules", headers=who.admin)
    body = answer.json()
    assert answer.headers["ETag"] == '"1"'
    assert body["version"] == 1
    assert [(r["extension"], r["allowed"], r["max_bytes"]) for r in body["rules"]] == [
        (".xlsx", True, 25_000_000),
        (".csv", True, 25_000_000),
        (".zip", True, 25_000_000),
    ]
    assert body["archive_limits"] == {"max_depth": 2, "max_files": 50, "max_ratio": 100}
    assert body["allowed_actions"] == ["edit"]
    assert body["withheld_actions"] == []


def test_a_reader_sees_the_edit_withheld(env: Env, database: Database) -> None:
    who = setup(database)
    body = env.client.get(f"{base(who.workspace)}/file-rules", headers=who.engineer).json()
    assert body["allowed_actions"] == []
    assert [(w["action"], w["code"]) for w in body["withheld_actions"]] == [("edit", "missing_capability")]
    assert put(env, who.engineer, who.workspace, csv(), '"1"').status_code == 403


def test_put_needs_if_match_and_a_stale_one_is_412(env: Env, database: Database) -> None:
    who = setup(database)
    assert put(env, who.admin, who.workspace, csv(), None).status_code == 428
    stale = put(env, who.admin, who.workspace, csv(), '"7"')
    assert stale.status_code == 412
    assert stale.json()["type"] == "/problems/content-changed"
    assert put(env, who.admin, who.workspace, csv(), 'W/"1"').status_code == 412
    kept = env.client.get(f"{base(who.workspace)}/file-rules", headers=who.admin)
    assert kept.json()["version"] == 1


def test_a_change_moves_the_version_on_and_the_old_tag_goes_stale(env: Env, database: Database) -> None:
    who = setup(database)
    done = put(env, who.admin, who.workspace, csv(False, 5_000_000), '"1"')
    body = done.json()
    assert done.status_code == 200
    assert done.headers["ETag"] == '"2"'
    assert body["version"] == 2
    row = next(r for r in body["rules"] if r["media_type"] == CSV)
    assert (row["allowed"], row["max_bytes"]) == (False, 5_000_000)
    assert len(body["rules"]) == 3
    assert put(env, who.admin, who.workspace, csv(), '"1"').status_code == 412
    again = put(
        env, who.admin, who.workspace, [{"media_type": ZIP, "allowed": True, "max_bytes": 50_000_000}], '"2"'
    )
    assert again.json()["version"] == 3
    shown = env.client.get(f"{base(who.workspace)}/file-rules", headers=who.engineer)
    assert shown.headers["ETag"] == '"3"'
    query = "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'file_rules.changed'"
    with database.admin() as admin:
        found = admin.execute(query, (who.workspace,)).fetchone()
    assert found is not None
    assert found[0] == 2


def test_the_gate_reads_what_the_route_wrote(env: Env, database: Database) -> None:
    who = setup(database)
    put(env, who.admin, who.workspace, csv(False, 5_000_000), '"1"')

    async def read() -> tuple[tuple[str, bool, int], ...]:
        async with (
            sessions(database) as pool,
            open_transaction(pool, workspace_id=who.workspace, user_id=None) as session,
        ):
            return tuple((r.media_type, r.allowed, r.max_bytes) for r in await effective_rules(session))

    assert (CSV, False, 5_000_000) in asyncio.run(read())


def test_an_unchanged_set_keeps_its_version(env: Env, database: Database) -> None:
    who = setup(database)
    same = put(env, who.admin, who.workspace, csv(True, 25_000_000), '"1"')
    assert same.status_code == 200
    assert same.json()["version"] == 1
    assert same.headers["ETag"] == '"1"'
    assert put(env, who.admin, who.workspace, csv(True, 25_000_000), "*").json()["version"] == 1


def test_bad_sizes_types_and_repeats_are_422(env: Env, database: Database) -> None:
    who = setup(database)
    assert put(env, who.admin, who.workspace, csv(True, 12_345), '"1"').status_code == 422
    assert (
        put(
            env,
            who.admin,
            who.workspace,
            [{"media_type": "application/pdf", "allowed": True, "max_bytes": 5_000_000}],
            '"1"',
        ).status_code
        == 422
    )
    assert put(env, who.admin, who.workspace, csv() + csv(), '"1"').status_code == 422
    assert put(env, who.admin, who.workspace, [], '"1"').status_code == 422
    sent = {**with_key(who.admin), "If-Match": '"1"'}
    url = f"{base(who.workspace)}/file-rules"
    assert env.client.put(url, json={"rules": csv(), "archive_limits": {}}, headers=sent).status_code == 422


def test_two_writers_with_one_tag_give_one_success(env: Env, database: Database) -> None:
    who = setup(database)

    def press(size: int) -> int:
        return put(env, who.admin, who.workspace, csv(True, size), '"1"').status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        codes = sorted(pool.map(press, (5_000_000, 50_000_000)))
    assert codes == [200, 412]


def test_a_repeat_with_the_same_key_replays_the_first_answer(env: Env, database: Database) -> None:
    who = setup(database)
    sent = {**with_key(who.admin), "If-Match": '"1"'}
    url = f"{base(who.workspace)}/file-rules"
    first = env.client.put(url, json={"rules": csv(False)}, headers=sent)
    again = env.client.put(url, json={"rules": csv(False)}, headers=sent)
    assert again.status_code == 200
    assert again.headers["Idempotent-Replayed"] == "true"
    assert again.json() == first.json()
    assert again.headers["ETag"] == '"2"'


def test_another_workspaces_rules_are_untouched(env: Env, database: Database) -> None:
    mine, other = setup(database), setup(database)
    put(env, mine.admin, mine.workspace, csv(False, 5_000_000), '"1"')
    seen = env.client.get(f"{base(other.workspace)}/file-rules", headers=other.admin).json()
    assert seen["version"] == 1
    assert all(r["allowed"] for r in seen["rules"])
    assert env.client.get(f"{base(other.workspace)}/file-rules", headers=mine.admin).status_code == 404


# J10's attachment rules against a real database: ETag, 428 and 412, the version, isolation.
