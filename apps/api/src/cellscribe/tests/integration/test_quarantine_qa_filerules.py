from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from typing import cast

import pytest
from httpx2 import Response

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import (
    Env,
    Setup,
    base,
    count,
    make_env,
    scalar,
    setup,
    with_key,
)

pytestmark = pytest.mark.integration
CSV = "text/csv"
ZIP = "application/zip"
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("qarules"))


def test_j10_file_rules_start_at_version_1_with_defaults_and_a_strong_etag(
    env: Env, database: Database
) -> None:
    who = setup(database)
    answer = env.client.get(f"{base(who.workspace)}/file-rules", headers=who.engineer)
    body = answer.json()
    assert answer.status_code == 200
    assert answer.headers["ETag"] == '"1"'
    assert body["version"] == 1
    assert {item["media_type"]: item["max_bytes"] for item in body["rules"]} == {
        XLSX: 25_000_000,
        CSV: 25_000_000,
        ZIP: 25_000_000,
    }
    assert body["archive_limits"] == {"max_depth": 2, "max_files": 50, "max_ratio": 100}
    assert body["allowed_actions"] == []
    assert body["withheld_actions"][0]["action"] == "edit"
    assert env.client.get(f"{base(who.workspace)}/file-rules", headers=who.admin).json()[
        "allowed_actions"
    ] == ["edit"]


def put(
    env: Env,
    who: Setup,
    rules: list[dict[str, object]],
    etag: str | None = '"1"',
    headers: dict[str, str] | None = None,
) -> Response:
    sent = {**(headers or with_key(who.admin))}
    if etag is not None:
        sent["If-Match"] = etag
    return env.client.put(f"{base(who.workspace)}/file-rules", json={"rules": rules}, headers=sent)


def test_j10_a_put_without_if_match_is_428_and_a_stale_one_is_412_and_neither_writes(
    env: Env, database: Database
) -> None:
    who = setup(database)
    rules = [{"media_type": CSV, "allowed": True, "max_bytes": 10_000_000}]
    assert put(env, who, rules, etag=None).status_code == 428
    assert put(env, who, rules, etag='"7"').status_code == 412
    assert put(env, who, rules, etag='W/"1"').status_code in (412, 428)
    assert (
        count(database, "SELECT count(*) FROM intake.file_rule WHERE workspace_id = %s", who.workspace) == 0
    )


def test_j10_a_put_moves_the_version_on_sets_the_etag_audits_and_the_old_etag_is_then_412(
    env: Env, database: Database
) -> None:
    who = setup(database)
    rules = [{"media_type": CSV, "allowed": False, "max_bytes": 10_000_000}]
    done = put(env, who, rules)
    assert done.status_code == 200
    assert done.headers["ETag"] == '"2"'
    body = done.json()
    assert body["version"] == 2
    by_type = {item["media_type"]: item for item in body["rules"]}
    assert (by_type[CSV]["allowed"], by_type[CSV]["max_bytes"]) == (False, 10_000_000)
    assert by_type[XLSX]["max_bytes"] == 25_000_000
    assert put(env, who, rules).status_code == 412
    read = env.client.get(f"{base(who.workspace)}/file-rules", headers=who.admin)
    assert (read.headers["ETag"], read.json()["version"]) == ('"2"', 2)
    audit = "SELECT detail FROM audit.event WHERE workspace_id = %s AND action = 'file_rules.changed'"
    with database.admin() as admin:
        detail = admin.execute(audit, (who.workspace,)).fetchone()
    assert detail is not None
    logged = cast(dict[str, dict[str, object]], detail[0])
    assert logged["new"][CSV] == {"allowed": False, "max_bytes": 10_000_000}
    assert logged["old"][CSV] == {"allowed": True, "max_bytes": 25_000_000}


def test_j10_two_writers_with_the_same_etag_give_one_200_and_one_412(env: Env, database: Database) -> None:
    who = setup(database)

    def send(size: int) -> int:
        rules = [{"media_type": ZIP, "allowed": True, "max_bytes": size}]
        return int(put(env, who, rules).status_code)

    with ThreadPoolExecutor(max_workers=2) as pool:
        codes = sorted(pool.map(send, [5_000_000, 10_000_000]))
    assert codes == [200, 412]
    assert (
        scalar(database, "SELECT version FROM intake.file_rule_set WHERE workspace_id = %s", who.workspace)
        == 2
    )


@pytest.mark.parametrize(
    "rules",
    [
        [],
        [{"media_type": CSV, "allowed": True, "max_bytes": 12_345}],
        [{"media_type": CSV, "allowed": True, "max_bytes": 52_428_800}],
        [{"media_type": "application/pdf", "allowed": True, "max_bytes": 5_000_000}],
        [
            {"media_type": CSV, "allowed": True, "max_bytes": 5_000_000},
            {"media_type": CSV, "allowed": False, "max_bytes": 5_000_000},
        ],
        [{"media_type": CSV, "allowed": True, "max_bytes": 5_000_000, "extra": 1}],
    ],
)
def test_j10_an_invalid_rule_set_is_422_and_the_version_stays(
    env: Env, database: Database, rules: list[dict[str, object]]
) -> None:
    who = setup(database)
    assert put(env, who, rules).status_code == 422
    read = env.client.get(f"{base(who.workspace)}/file-rules", headers=who.admin).json()
    assert read["version"] == 1


def test_j10_file_rules_of_one_workspace_never_change_another_and_changing_needs_manage(
    env: Env, database: Database
) -> None:
    one, two = setup(database), setup(database)
    rules = [{"media_type": XLSX, "allowed": False, "max_bytes": 5_000_000}]
    assert put(env, one, rules).status_code == 200
    other = env.client.get(f"{base(two.workspace)}/file-rules", headers=two.admin).json()
    assert other["version"] == 1
    assert all(item["allowed"] for item in other["rules"])
    assert put(env, two, rules, headers=with_key(two.engineer)).status_code == 403
    assert put(env, one, rules, etag='"2"', headers=with_key(two.admin)).status_code in (403, 404)


def test_j10_the_same_key_replays_a_put_with_the_same_etag(env: Env, database: Database) -> None:
    who = setup(database)
    headers = with_key(who.admin)
    rules = [{"media_type": ZIP, "allowed": False, "max_bytes": 5_000_000}]
    first = put(env, who, rules, headers=headers)
    second = put(env, who, rules, headers=headers)
    assert (first.status_code, second.status_code) == (200, 200)
    assert second.json() == first.json()
    assert second.headers["ETag"] == '"2"'


# QA flows for J10's file rules: defaults, If-Match, versions, limits, tenancy and replays.
