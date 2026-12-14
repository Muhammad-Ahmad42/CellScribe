from collections.abc import Iterator
from uuid import uuid4

import pytest
from httpx2 import Response

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import (
    Env,
    Setup,
    base,
    count,
    make_env,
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


def add(env: Env, who: Setup, pattern: str, headers: dict[str, str] | None = None) -> Response:
    return env.client.post(
        f"{base(who.workspace)}/sender-allowlist",
        json={"pattern": pattern},
        headers=headers or with_key(who.admin),
    )


def test_j10_adding_lower_cases_and_a_duplicate_in_any_case_is_409(env: Env, database: Database) -> None:
    who = setup(database)
    first = add(env, who, "Billing@Sender.Example")
    assert first.status_code == 201
    assert first.json()["pattern"] == "billing@sender.example"
    assert first.json()["kind"] == "address"
    again = add(env, who, "BILLING@sender.example")
    assert again.status_code == 409
    assert again.json()["type"] == "/problems/sender-already-allowed"
    domain = add(env, who, "@Sender.Example")
    assert domain.status_code == 201
    assert (domain.json()["pattern"], domain.json()["kind"]) == ("@sender.example", "domain")


def test_j10_the_same_pattern_in_two_workspaces_is_allowed_and_kept_apart(
    env: Env, database: Database
) -> None:
    one, two = setup(database), setup(database)
    assert add(env, one, "a@shared.example").status_code == 201
    assert add(env, two, "a@shared.example").status_code == 201
    listing = env.client.get(f"{base(one.workspace)}/sender-allowlist", headers=one.admin).json()
    assert [item["pattern"] for item in listing["data"]] == ["a@shared.example"]
    entry = listing["data"][0]["id"]
    foreign = env.client.delete(f"{base(two.workspace)}/sender-allowlist/{entry}", headers=two.admin)
    assert foreign.status_code == 404
    assert (
        len(env.client.get(f"{base(one.workspace)}/sender-allowlist", headers=one.admin).json()["data"]) == 1
    )


@pytest.mark.parametrize(
    "pattern",
    [
        "",
        "ab",
        "nodomain",
        "a@b",
        "@",
        "@x",
        "a@@b.example",
        "a b@x.example",
        "a@x.example\n",
        "a@-x.example",
        "a@x_y.example",
        "bil\u202eling@x.example",
        "a\u200b@x.example",
        "a\x00@x.example",
        "a@x.example.",
        "a@x..example",
    ],
)
def test_j10_a_malformed_or_hidden_pattern_is_422_and_writes_nothing(
    env: Env, database: Database, pattern: str
) -> None:
    who = setup(database)
    answer = add(env, who, pattern)
    assert answer.status_code == 422, answer.text
    listed = "SELECT count(*) FROM intake.sender_allowlist WHERE workspace_id = %s"
    assert count(database, listed, who.workspace) == 0


def test_j10_the_length_limit_is_254(env: Env, database: Database) -> None:
    who = setup(database)
    domain = ".".join(["a" * 60] * 3) + ".example"
    longest = ("x" * (254 - len(domain) - 1)) + "@" + domain
    assert len(longest) == 254
    assert add(env, who, longest).status_code == 201
    assert add(env, who, "y" + longest).status_code == 422


def test_j10_the_note_is_limited_and_an_empty_note_is_stored_as_none(env: Env, database: Database) -> None:
    who = setup(database)
    url = f"{base(who.workspace)}/sender-allowlist"
    long = env.client.post(
        url, json={"pattern": "n@x.example", "note": "n" * 121}, headers=with_key(who.admin)
    )
    assert long.status_code == 422
    empty = env.client.post(url, json={"pattern": "n@x.example", "note": ""}, headers=with_key(who.admin))
    assert empty.status_code == 201
    assert empty.json()["note"] is None
    extra = env.client.post(
        url, json={"pattern": "m@x.example", "kind": "domain"}, headers=with_key(who.admin)
    )
    assert extra.status_code == 422


def test_j10_reading_needs_read_and_changing_needs_manage_with_withheld_actions_shown(
    env: Env, database: Database
) -> None:
    who = setup(database)
    url = f"{base(who.workspace)}/sender-allowlist"
    assert add(env, who, "a@x.example").status_code == 201
    assert add(env, who, "b@x.example", with_key(who.engineer)).status_code == 403
    shown = env.client.get(url, headers=who.engineer)
    assert shown.status_code == 200
    assert {item["action"] for item in shown.json()["withheld_actions"]} == {"add", "remove"}
    assert env.client.get(url, headers=who.admin).json()["withheld_actions"] == []
    entry = shown.json()["data"][0]["id"]
    assert env.client.delete(f"{url}/{entry}", headers=who.engineer).status_code == 403
    assert (
        count(database, "SELECT count(*) FROM intake.sender_allowlist WHERE workspace_id = %s", who.workspace)
        == 1
    )


def test_j10_remove_deletes_audits_and_a_second_remove_is_404(env: Env, database: Database) -> None:
    who = setup(database)
    entry = add(env, who, "a@x.example").json()["id"]
    url = f"{base(who.workspace)}/sender-allowlist/{entry}"
    assert env.client.delete(url, headers=who.admin).status_code == 204
    assert env.client.delete(url, headers=who.admin).status_code == 404
    audit = "SELECT action FROM audit.event WHERE workspace_id = %s AND action LIKE 'sender.%%'"
    with database.admin() as admin:
        actions = {row[0] for row in admin.execute(audit, (who.workspace,)).fetchall()}
    assert {"sender.allowed", "sender.removed"} <= actions
    assert (
        env.client.delete(f"{base(who.workspace)}/sender-allowlist/{uuid4()}", headers=who.admin).status_code
        == 404
    )


def test_j10_the_list_pages_without_gaps_and_refuses_a_bad_cursor_and_limit(
    env: Env, database: Database
) -> None:
    who = setup(database)
    for index in range(5):
        assert add(env, who, f"u{index}@x.example").status_code == 201
    url = f"{base(who.workspace)}/sender-allowlist"
    seen, cursor = [], None
    for _ in range(5):
        query = {"limit": 2, **({"cursor": cursor} if cursor else {})}
        page = env.client.get(url, params=query, headers=who.admin).json()
        seen += [item["pattern"] for item in page["data"]]
        cursor = page["next_cursor"]
        if cursor is None:
            break
    assert sorted(seen) == [f"u{index}@x.example" for index in range(5)]
    assert len(set(seen)) == 5
    assert env.client.get(url, params={"cursor": "garbage"}, headers=who.admin).status_code == 422
    assert env.client.get(url, params={"limit": 0}, headers=who.admin).status_code == 422
    assert env.client.get(url, params={"limit": 201}, headers=who.admin).status_code == 422


def test_j10_the_same_key_replays_an_add_and_a_different_body_is_422(env: Env, database: Database) -> None:
    who = setup(database)
    headers = with_key(who.admin)
    first = add(env, who, "a@x.example", headers)
    second = add(env, who, "a@x.example", headers)
    assert (first.status_code, second.status_code) == (201, 201)
    assert second.json() == first.json()
    other = add(env, who, "b@x.example", headers)
    assert other.status_code == 422
    assert other.json()["type"] == "/problems/idempotency-key-reused"
    without = env.client.post(
        f"{base(who.workspace)}/sender-allowlist", json={"pattern": "c@x.example"}, headers=who.admin
    )
    assert without.status_code in (400, 422)


# QA flows for J10's allowlist: limits, tenancy, capabilities, paging and replays.
