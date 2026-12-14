from collections.abc import Iterator
from uuid import UUID

import httpx2
import pytest

from cellscribe.tests.integration.calls import As, run
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import Env, base, make_env, setup, with_key

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("allowlist"))


def add(
    env: Env, headers: dict[str, str], workspace: UUID, pattern: str, note: str | None = None
) -> httpx2.Response:
    return env.client.post(
        f"/v1/workspaces/{workspace}/sender-allowlist",
        json={"pattern": pattern, "note": note},
        headers=with_key(headers),
    )


def test_an_address_and_a_domain_are_added_lower_cased(env: Env, database: Database) -> None:
    who = setup(database)
    first = add(env, who.admin, who.workspace, "Quality.Desk@Regulator.Example", "Service desk")
    second = add(env, who.admin, who.workspace, "@Example.com")
    assert (first.status_code, second.status_code) == (201, 201)
    body = first.json()
    assert (body["pattern"], body["kind"], body["note"]) == (
        "quality.desk@regulator.example",
        "address",
        "Service desk",
    )
    assert body["added_by"]["name"] == "Person"
    assert second.json()["kind"] == "domain"
    assert second.json()["note"] is None


def test_a_duplicate_is_a_409_pointing_at_the_pattern(env: Env, database: Database) -> None:
    who = setup(database)
    assert add(env, who.admin, who.workspace, "ops@example.com").status_code == 201
    again = add(env, who.admin, who.workspace, "OPS@example.com")
    problem = again.json()
    assert again.status_code == 409
    assert problem["type"] == "/problems/sender-already-allowed"
    assert problem["errors"][0]["pointer"] == "/pattern"


def test_a_bad_pattern_a_hidden_character_and_a_long_note_are_422(env: Env, database: Database) -> None:
    who = setup(database)
    bad = ["nope", "a@b", "@", f"a{chr(0x202E)}b@example.com", "a" * 250 + "@example.com"]
    for pattern in bad:
        assert add(env, who.admin, who.workspace, pattern).status_code == 422, pattern
    assert add(env, who.admin, who.workspace, "ok@example.com", "n" * 121).status_code == 422
    url = f"{base(who.workspace)}/sender-allowlist"
    assert env.client.post(url, json={"pattern": "ok@example.com"}, headers=who.admin).status_code == 422


def test_the_list_is_newest_first_pages_and_names_withheld_actions(env: Env, database: Database) -> None:
    who = setup(database)
    for name in ("a", "b", "c"):
        add(env, who.admin, who.workspace, f"{name}@example.com")
    url = f"{base(who.workspace)}/sender-allowlist"
    first = env.client.get(url, params={"limit": 2}, headers=who.engineer).json()
    assert [row["pattern"] for row in first["data"]] == ["c@example.com", "b@example.com"]
    assert first["next_cursor"] is not None
    codes = [(w["action"], w["code"]) for w in first["withheld_actions"]]
    assert codes == [("add", "missing_capability"), ("remove", "missing_capability")]
    rest = env.client.get(url, params={"limit": 2, "cursor": first["next_cursor"]}, headers=who.admin).json()
    assert [row["pattern"] for row in rest["data"]] == ["a@example.com"]
    assert rest["next_cursor"] is None
    assert rest["withheld_actions"] == []


def test_a_reader_cannot_add_or_remove(env: Env, database: Database) -> None:
    who = setup(database)
    created = add(env, who.admin, who.workspace, "x@example.com").json()
    assert add(env, who.engineer, who.workspace, "y@example.com").status_code == 403
    url = f"{base(who.workspace)}/sender-allowlist/{created['id']}"
    assert env.client.delete(url, headers=who.engineer).status_code == 403


def test_remove_deletes_once_audits_and_never_reaches_another_workspace(env: Env, database: Database) -> None:
    mine, other = setup(database), setup(database)
    created = add(env, mine.admin, mine.workspace, "x@example.com").json()
    foreign = add(env, other.admin, other.workspace, "z@example.com").json()
    url = f"{base(mine.workspace)}/sender-allowlist"
    assert env.client.delete(f"{url}/{foreign['id']}", headers=mine.admin).status_code == 404
    assert env.client.delete(f"{url}/{created['id']}", headers=mine.admin).status_code == 204
    assert env.client.delete(f"{url}/{created['id']}", headers=mine.admin).status_code == 404
    assert env.client.get(url, headers=mine.admin).json()["data"] == []
    assert (
        len(env.client.get(f"{base(other.workspace)}/sender-allowlist", headers=other.admin).json()["data"])
        == 1
    )
    query = (
        "SELECT count(*) FROM audit.event WHERE workspace_id = %s "
        "AND action IN ('sender.allowed', 'sender.removed')"
    )
    with database.admin() as admin:
        row = admin.execute(query, (mine.workspace,)).fetchone()
    assert row is not None
    assert row[0] == 2


def test_the_tables_hide_their_rows_from_another_workspace(env: Env, database: Database) -> None:
    mine, other = setup(database), setup(database)
    add(env, mine.admin, mine.workspace, "x@example.com")
    env.client.put(
        f"{base(mine.workspace)}/file-rules",
        json={"rules": [{"media_type": "text/csv", "allowed": False, "max_bytes": 5000000}]},
        headers={**with_key(mine.admin), "If-Match": '"1"'},
    )
    counts = {
        "intake.sender_allowlist": "SELECT count(*) FROM intake.sender_allowlist",
        "intake.file_rule": "SELECT count(*) FROM intake.file_rule",
        "intake.file_rule_set": "SELECT count(*) FROM intake.file_rule_set",
        "intake.hold": "SELECT count(*) FROM intake.hold",
    }
    for table, query in counts.items():
        assert run(database, query, None, As(workspace=other.workspace)) == [(0,)], table
    refused = run(
        database,
        "UPDATE intake.sender_allowlist SET note = 'x' WHERE workspace_id = :w",
        {"w": mine.workspace},
        As(workspace=other.workspace),
    )
    assert refused == 0


# J10's allowlist against a real database: adding, duplicates, refusals, paging, removing, isolation.
