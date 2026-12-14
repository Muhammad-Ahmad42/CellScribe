from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import (
    FAILING,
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
    yield from make_env(database, tmp_path_factory.mktemp("qaflows"))


def test_f7_another_workspaces_hold_is_not_found_for_every_route_and_stays_untouched(
    env: Env, database: Database
) -> None:
    mine = setup(database)
    theirs, found = held(env, database, Spec(files=(FileSpec(),)))
    url = f"{base(mine.workspace)}/quarantine/{found.message_id}"
    checks = [
        env.client.get(url, headers=mine.admin),
        env.client.post(f"{url}/release", headers=with_key(mine.admin)),
        env.client.delete(url, headers=with_key(mine.admin)),
        env.client.post(f"{url}/allow-sender", headers=with_key(mine.admin)),
    ]
    assert [item.status_code for item in checks] == [404, 404, 404, 404]
    assert env.client.get(f"{base(mine.workspace)}/quarantine", headers=mine.admin).json()["total"] == 0
    cross = env.client.get(f"{base(theirs.workspace)}/quarantine/{found.message_id}", headers=mine.admin)
    assert cross.status_code in (403, 404)
    state = "SELECT released_at IS NULL AND deleted_at IS NULL FROM intake.hold WHERE message_id = %s"
    assert scalar(database, state, found.message_id) is True
    assert exists(env, found.raw.value)
    sender = "SELECT count(*) FROM intake.sender_allowlist WHERE workspace_id IN (%s, %s)"
    assert count(database, sender, mine.workspace, theirs.workspace) == 0


def test_f7_release_and_delete_need_their_capabilities(env: Env, database: Database) -> None:
    who, found = held(env, database)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    for method, path in (("post", f"{url}/release"), ("delete", url), ("post", f"{url}/allow-sender")):
        answer = getattr(env.client, method)(path, headers=with_key(who.engineer))
        assert answer.status_code == 403, path
    assert (
        scalar(database, "SELECT released_at FROM intake.hold WHERE message_id = %s", found.message_id)
        is None
    )
    assert exists(env, found.raw.value)


def test_f7_the_masked_body_goes_only_to_a_caller_who_may_release(env: Env, database: Database) -> None:
    who, found = held(env, database, Spec(body="Call [phone number] now"))
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    assert env.client.get(url, headers=who.admin).json()["body_text"] == "Call [phone number] now"
    reader = env.client.get(url, headers=who.engineer)
    assert reader.status_code == 200
    assert reader.json()["body_text"] is None
    assert "Call [phone number]" not in reader.text
    assert reader.json()["subject"] == "Account statement"


@pytest.mark.parametrize(
    "spec",
    [
        Spec(reasons=("authentication_failed",), auth=FAILING),
        Spec(auth=""),
        Spec(auth="mx.example; spf=none; dkim=none; dmarc=none"),
        Spec(auth="mx.example; spf=pass; dkim=pass; dmarc=fail"),
        Spec(from_addr=""),
        Spec(from_addr="@sender.example"),
        Spec(from_addr="a@b@sender.example"),
        Spec(from_addr="a b@sender.example"),
    ],
)
def test_f7_allow_sender_refuses_an_unauthenticated_or_unusable_address(
    env: Env, database: Database, spec: Spec
) -> None:
    who, found = held(env, database, spec)
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    answer = env.client.post(f"{url}/allow-sender", headers=with_key(who.admin))
    assert answer.status_code == 409
    assert answer.json()["type"] == "/problems/sender-not-authenticated"
    listed = "SELECT count(*) FROM intake.sender_allowlist WHERE workspace_id = %s"
    assert count(database, listed, who.workspace) == 0
    shown = env.client.get(url, headers=who.admin).json()
    assert "allow_sender" not in shown["allowed_actions"]
    assert "sender_not_authenticated" in [item["code"] for item in shown["withheld_actions"]]


def test_f7_allow_sender_adds_the_exact_lower_cased_address_never_the_domain(
    env: Env, database: Database
) -> None:
    who, found = held(env, database, Spec(from_addr="Billing@Sender.Example"))
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    answer = env.client.post(f"{url}/allow-sender", headers=with_key(who.admin))
    assert answer.status_code == 201
    assert answer.json()["pattern"] == "billing@sender.example"
    rows = "SELECT pattern, kind FROM intake.sender_allowlist WHERE workspace_id = %s"
    with database.admin() as admin:
        found_rows = [tuple(row) for row in admin.execute(rows, (who.workspace,)).fetchall()]
    assert found_rows == [("billing@sender.example", "address")]
    held_still = "SELECT released_at IS NULL FROM intake.hold WHERE message_id = %s"
    assert scalar(database, held_still, found.message_id) is True


def test_f7_allow_sender_never_stores_a_hidden_character_in_the_pattern(env: Env, database: Database) -> None:
    who, found = held(env, database, Spec(from_addr="bil\u202eling@sender.example"))
    url = f"{base(who.workspace)}/quarantine/{found.message_id}"
    answer = env.client.post(f"{url}/allow-sender", headers=with_key(who.admin))
    stored = "SELECT pattern FROM intake.sender_allowlist WHERE workspace_id = %s"
    with database.admin() as admin:
        patterns = [row[0] for row in admin.execute(stored, (who.workspace,)).fetchall()]
    assert answer.status_code == 409, patterns
    assert patterns == []


def test_f7_a_gate_hold_release_queues_an_agent_job_and_a_sorting_hold_too(
    env: Env, database: Database
) -> None:
    for stage in ("gate", "sorting"):
        reasons = ("unknown_type",) if stage == "sorting" else ("sender_not_allowed",)
        who, found = held(env, database, Spec(stage=stage, reasons=reasons))
        url = f"{base(who.workspace)}/quarantine/{found.message_id}/release"
        assert env.client.post(url, headers=with_key(who.admin)).status_code == 202
        jobs = "SELECT count(*) FROM core.job WHERE workspace_id = %s AND kind = 'agent'"
        assert count(database, jobs, who.workspace) == 1


def test_f7_a_missing_hold_in_my_workspace_is_404(env: Env, database: Database) -> None:
    who = setup(database)
    ghost = "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01"
    url = f"{base(who.workspace)}/quarantine/{ghost}"
    assert env.client.get(url, headers=who.admin).status_code == 404
    assert env.client.post(f"{url}/release", headers=with_key(who.admin)).status_code == 404
    assert env.client.delete(url, headers=with_key(who.admin)).status_code == 404
    assert env.client.get(f"{base(who.workspace)}/quarantine/not-a-uuid", headers=who.admin).status_code in (
        404,
        422,
    )


def test_f7_hold_message_helper_leaves_the_workspace_clean(env: Env, database: Database) -> None:
    who = setup(database)
    with database.admin() as admin:
        hold_message(admin, env.root, who.workspace)
    assert env.client.get(f"{base(who.workspace)}/quarantine", headers=who.admin).json()["total"] == 1


# QA flows for F7: tenancy, capabilities, the masked body and allow-sender.
