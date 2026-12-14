from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import (
    FAILING,
    Env,
    FileSpec,
    Spec,
    base,
    held,
    hold_message,
    make_env,
    setup,
    with_key,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("qaviews"))


def test_f7_untrusted_text_is_escaped_in_the_list_and_the_detail(env: Env, database: Database) -> None:
    spec = Spec(
        from_name="Bo\u202eb\u200b",
        subject="Pay\u202e now\x07",
        body="line1\r\nline2\ttab\u2066x\x01",
        files=(FileSpec(name="a\u202ecsv.exe", verdict="infected", scan="infected", threat="Eicar"),),
    )
    who, found = held(env, database, spec)
    listing = env.client.get(f"{base(who.workspace)}/quarantine", headers=who.admin)
    detail = env.client.get(f"{base(who.workspace)}/quarantine/{found.message_id}", headers=who.admin)
    for answer in (listing, detail):
        for bad in ("\u202e", "\u200b", "\u2066", "\x07", "\x01"):
            assert bad not in answer.text
    item = listing.json()["data"][0]
    assert item["from"]["display_name"] == "Bo[U+202E]b[U+200B]"
    assert item["subject"] == "Pay[U+202E] now[U+0007]"
    body = detail.json()
    assert body["body_text"] == "line1\nline2\ttab[U+2066]x[U+0001]"
    assert body["attachments"][0]["name"] == "a[U+202E]csv.exe"
    assert body["attachments"][0]["threat_name"] == "Eicar"


def test_f7_the_detail_matches_the_contract_shape_for_a_held_message(env: Env, database: Database) -> None:
    who, found = held(env, database, Spec(files=(FileSpec(),)))
    body = env.client.get(f"{base(who.workspace)}/quarantine/{found.message_id}", headers=who.admin).json()
    assert set(body) == {
        "id",
        "from",
        "subject",
        "received_at",
        "held_at",
        "reasons",
        "attachment_count",
        "checks",
        "attachments",
        "body_text",
        "sender_allowed",
        "status",
        "released_by",
        "released_at",
        "allowed_actions",
        "withheld_actions",
    }
    assert body["status"] == "held"
    assert body["released_by"] is None
    assert body["released_at"] is None
    assert body["checks"]["authentication"]["result"] == "passed"
    assert body["checks"]["authentication"]["results"] == {"spf": "pass", "dkim": "pass", "dmarc": "pass"}
    assert body["checks"]["allowlist"]["result"] == "failed"
    assert body["allowed_actions"] == ["release", "delete", "allow_sender"]
    assert body["attachment_count"] == 1
    assert set(body["attachments"][0]) >= {"name", "media_type", "size_bytes", "verdict", "threat_name"}


def test_f7_a_failed_authentication_shows_failed_and_withholds_allow_sender(
    env: Env, database: Database
) -> None:
    who, found = held(env, database, Spec(reasons=("authentication_failed",), auth=FAILING))
    body = env.client.get(f"{base(who.workspace)}/quarantine/{found.message_id}", headers=who.admin).json()
    assert body["checks"]["authentication"]["result"] == "failed"
    assert body["reasons"] == ["authentication_failed"]
    assert body["allowed_actions"] == ["release", "delete"]


def test_f7_the_viewer_sees_withheld_reasons_with_roles_and_no_actions(env: Env, database: Database) -> None:
    who, found = held(env, database)
    body = env.client.get(f"{base(who.workspace)}/quarantine/{found.message_id}", headers=who.engineer).json()
    assert body["allowed_actions"] == []
    assert {item["action"] for item in body["withheld_actions"]} == {"release", "delete", "allow_sender"}
    assert all(
        item["code"] == "missing_capability" and item["required_roles"] for item in body["withheld_actions"]
    )


def test_f7_the_list_is_newest_first_pages_with_a_total_and_hides_handled_holds(
    env: Env, database: Database
) -> None:
    who = setup(database)
    ids = []
    with database.admin() as admin:
        for age in ("5 hours", "4 hours", "3 hours", "2 hours", "1 hours"):
            ids.append(str(hold_message(admin, env.root, who.workspace, Spec(age=age)).message_id))
    url = f"{base(who.workspace)}/quarantine"
    first = env.client.get(url, params={"limit": 2}, headers=who.admin).json()
    assert first["total"] == 5
    assert [item["id"] for item in first["data"]] == [ids[4], ids[3]]
    second = env.client.get(
        url, params={"limit": 2, "cursor": first["next_cursor"]}, headers=who.admin
    ).json()
    assert [item["id"] for item in second["data"]] == [ids[2], ids[1]]
    third = env.client.get(
        url, params={"limit": 2, "cursor": second["next_cursor"]}, headers=who.admin
    ).json()
    assert [item["id"] for item in third["data"]] == [ids[0]]
    assert third["next_cursor"] is None
    release = f"{url}/{ids[4]}/release"
    assert env.client.post(release, headers=with_key(who.admin)).status_code == 202
    after = env.client.get(url, headers=who.admin).json()
    assert after["total"] == 4
    assert ids[4] not in [item["id"] for item in after["data"]]
    assert env.client.get(url, params={"cursor": "%%%"}, headers=who.admin).status_code == 422
    assert env.client.get(url, params={"limit": 0}, headers=who.admin).status_code == 422


def test_f7_a_hold_with_no_single_address_shows_the_visible_placeholder(env: Env, database: Database) -> None:
    who, found = held(env, database, Spec(from_addr="", from_name=None, subject=None, body=None))
    item = env.client.get(f"{base(who.workspace)}/quarantine", headers=who.admin).json()["data"][0]
    assert len(item["from"]["address"]) >= 3
    assert item["subject"] is None
    body = env.client.get(f"{base(who.workspace)}/quarantine/{found.message_id}", headers=who.admin).json()
    assert body["body_text"] is None
    assert body["sender_allowed"] is False


def test_f7_a_long_body_is_clipped_to_20000_characters_after_escaping(env: Env, database: Database) -> None:
    who, found = held(env, database, Spec(body="\u202e" * 4000 + "a" * 16000))
    body = env.client.get(f"{base(who.workspace)}/quarantine/{found.message_id}", headers=who.admin).json()
    assert len(body["body_text"]) <= 20000


def test_f7_the_list_needs_the_read_capability_and_never_leaks_across_workspaces(
    env: Env, database: Database
) -> None:
    mine, theirs = setup(database), setup(database)
    with database.admin() as admin:
        hold_message(admin, env.root, theirs.workspace)
    assert env.client.get(f"{base(mine.workspace)}/quarantine", headers=mine.admin).json()["data"] == []
    anonymous = env.client.get(f"{base(mine.workspace)}/quarantine")
    assert anonymous.status_code == 401
    assert env.client.get(f"{base(theirs.workspace)}/quarantine", headers=mine.admin).status_code in (
        403,
        404,
    )


# QA views for F7: the shapes, the escaping, the paging and what each reader sees.
