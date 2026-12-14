from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import (
    FAILING,
    Env,
    FileSpec,
    Spec,
    base,
    hold_message,
    make_env,
    setup,
)

pytestmark = pytest.mark.integration
BIDI = chr(0x202E)


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("views"))


def test_the_list_is_newest_first_with_its_total(env: Env, database: Database) -> None:
    who = setup(database)
    with database.admin() as admin:
        old = hold_message(admin, env.root, who.workspace, Spec(age="2 hours", subject="Old"))
        new = hold_message(admin, env.root, who.workspace, Spec(age="1 minute", files=(FileSpec(),)))
    body = env.client.get(f"{base(who.workspace)}/quarantine", headers=who.engineer).json()
    assert [item["id"] for item in body["data"]] == [str(new.message_id), str(old.message_id)]
    assert body["total"] == 2
    assert body["next_cursor"] is None
    first = body["data"][0]
    assert first["from"] == {"address": "billing@sender.example", "display_name": None}
    assert (first["held_at"], first["reasons"], first["attachment_count"]) == (
        "gate",
        ["sender_not_allowed"],
        1,
    )


def test_the_list_pages_with_a_cursor(env: Env, database: Database) -> None:
    who = setup(database)
    with database.admin() as admin:
        made = [hold_message(admin, env.root, who.workspace, Spec(age=f"{n} hours")) for n in (1, 2, 3)]
    url = f"{base(who.workspace)}/quarantine"
    first = env.client.get(url, params={"limit": 2}, headers=who.engineer).json()
    assert len(first["data"]) == 2
    assert first["next_cursor"]
    assert first["total"] == 3
    second = env.client.get(
        url, params={"limit": 2, "cursor": first["next_cursor"]}, headers=who.engineer
    ).json()
    assert [item["id"] for item in second["data"]] == [str(made[2].message_id)]
    assert second["next_cursor"] is None
    assert env.client.get(url, params={"cursor": "nope"}, headers=who.engineer).status_code == 422


def test_the_masked_text_needs_the_release_capability(env: Env, database: Database) -> None:
    who = setup(database)
    with database.admin() as admin:
        held = hold_message(admin, env.root, who.workspace)
    url = f"{base(who.workspace)}/quarantine/{held.message_id}"
    seen = env.client.get(url, headers=who.engineer).json()
    assert seen["body_text"] is None
    assert seen["subject"] == "Account statement"
    assert seen["allowed_actions"] == []
    assert [(item["action"], item["code"]) for item in seen["withheld_actions"]] == [
        ("release", "missing_capability"),
        ("delete", "missing_capability"),
        ("allow_sender", "missing_capability"),
    ]
    assert seen["withheld_actions"][0]["required_roles"] == ["Workspace admin"]
    own = env.client.get(url, headers=who.admin).json()
    assert own["body_text"] == "Dear customer, call [phone number]."
    assert own["allowed_actions"] == ["release", "delete", "allow_sender"]
    assert own["status"] == "held"
    assert own["released_by"] is None


def test_untrusted_text_is_escaped_in_every_view(env: Env, database: Database) -> None:
    who = setup(database)
    spec = Spec(
        from_name=f"Finance{BIDI}team",
        subject=f"Pay{BIDI}now",
        body=f"line one\r\nInvoice{BIDI}fdp.exe",
        files=(FileSpec(name=f"a{BIDI}b.zip", verdict="infected", scan="infected", threat="Eicar-Test"),),
        reasons=("infected",),
    )
    with database.admin() as admin:
        held = hold_message(admin, env.root, who.workspace, spec)
    url = f"{base(who.workspace)}/quarantine/{held.message_id}"
    seen = env.client.get(url, headers=who.admin).json()
    assert seen["from"]["display_name"] == "Finance[U+202E]team"
    assert seen["subject"] == "Pay[U+202E]now"
    assert seen["body_text"] == "line one\nInvoice[U+202E]fdp.exe"
    assert seen["attachments"][0]["name"] == "a[U+202E]b.zip"
    page = env.client.get(f"{base(who.workspace)}/quarantine", headers=who.admin).json()
    assert page["data"][0]["subject"] == "Pay[U+202E]now"
    assert BIDI not in env.client.get(url, headers=who.admin).text


def test_an_infected_email_withholds_release_and_a_failed_sender_withholds_allowing(
    env: Env, database: Database
) -> None:
    who = setup(database)
    infected = Spec(
        reasons=("infected",), files=(FileSpec(verdict="infected", scan="infected", threat="Eicar-Test"),)
    )
    failed = Spec(reasons=("authentication_failed", "sender_not_allowed"), auth=FAILING)
    with database.admin() as admin:
        first = hold_message(admin, env.root, who.workspace, infected)
        second = hold_message(admin, env.root, who.workspace, failed)
    one = env.client.get(f"{base(who.workspace)}/quarantine/{first.message_id}", headers=who.admin).json()
    assert "release" not in one["allowed_actions"]
    assert [(w["action"], w["code"]) for w in one["withheld_actions"]] == [("release", "infected_attachment")]
    assert one["attachments"][0]["threat_name"] == "Eicar-Test"
    assert one["checks"]["attachments"] == {"result": "failed"}
    two = env.client.get(f"{base(who.workspace)}/quarantine/{second.message_id}", headers=who.admin).json()
    assert two["allowed_actions"] == ["release", "delete"]
    assert [(w["action"], w["code"]) for w in two["withheld_actions"]] == [
        ("allow_sender", "sender_not_authenticated")
    ]
    assert two["checks"]["authentication"] == {
        "result": "failed",
        "results": {"spf": "softfail", "dkim": "none", "dmarc": "fail"},
    }


def test_another_workspaces_hold_is_not_found(env: Env, database: Database) -> None:
    mine, other = setup(database), setup(database)
    with database.admin() as admin:
        theirs = hold_message(admin, env.root, other.workspace)
    path = f"{base(mine.workspace)}/quarantine/{theirs.message_id}"
    assert env.client.get(path, headers=mine.admin).status_code == 404
    assert env.client.get(f"{base(mine.workspace)}/quarantine", headers=mine.admin).json()["total"] == 0
    assert env.client.get(f"{base(other.workspace)}/quarantine", headers=mine.admin).status_code == 404


# F7's reads against a real database: list order and paging, masked text, escaping, actions, isolation.
