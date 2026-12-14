from collections.abc import Iterator
from uuid import UUID, uuid4

import pytest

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
CAUSE = (
    "INSERT INTO analysis.cause_type (id, workspace_id, code, family, name) "
    "VALUES (%s, %s, %s, 'capacity', 'X')"
)


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("settings"))


def with_cause(database: Database, workspace: UUID, code: str = "x2_link_fault") -> None:
    with database.admin() as admin:
        admin.execute(CAUSE, (uuid4(), workspace, code))


def action(title: str = "Check the link", cause: str = "x2_link_fault") -> dict[str, object]:
    return {"cause_code": cause, "title": title, "owner": "Transport team", "reference": None, "hints": []}


def test_settings_are_read_and_a_stale_tag_is_412(env: Env, database: Database) -> None:
    who = setup(database)
    got = env.client.get(f"{base(who.workspace)}/settings", headers=who.admin)
    assert got.status_code == 200
    assert got.json()["allowed_actions"] == ["edit_details", "edit_limits"]
    tag = got.headers["ETag"]
    path = f"{base(who.workspace)}/settings"
    sent = {**with_key(who.admin), "If-Match": tag}
    done = env.client.patch(path, json={"stale_after_hours": 30, "data_health_threshold": 70}, headers=sent)
    assert done.status_code == 200
    assert (done.json()["stale_after_hours"], done.json()["data_health_threshold"]) == (30, 70)
    again = env.client.patch(
        path, json={"stale_after_hours": 31}, headers={**with_key(who.admin), "If-Match": tag}
    )
    assert again.status_code == 412


def test_a_zone_needs_an_organisation_admin(env: Env, database: Database) -> None:
    who = setup(database)
    path = f"{base(who.workspace)}/settings"
    got = env.client.get(path, headers=who.admin)
    sent = {**with_key(who.admin), "If-Match": got.headers["ETag"]}
    refused = env.client.patch(path, json={"name": "North", "time_zone": "Asia/Riyadh"}, headers=sent)
    assert refused.status_code == 403
    assert refused.json()["errors"][0]["pointer"] == "/time_zone"
    assert env.client.get(path, headers=who.admin).json()["name"] != "North"


def test_an_engineer_is_refused_a_field(env: Env, database: Database) -> None:
    who = setup(database)
    path = f"{base(who.workspace)}/settings"
    sent = {**with_key(who.engineer), "If-Match": "*"}
    refused = env.client.patch(path, json={"region": "North"}, headers=sent)
    assert refused.status_code == 403
    assert refused.json()["errors"][0]["pointer"] == "/region"


def test_preferences_are_own_and_service_alert_stays_on(env: Env, database: Database) -> None:
    who = setup(database)
    path = f"{base(who.workspace)}/notification-preferences"
    body = {"preferences": [{"event_kind": "alert", "channels": {"email": False}}]}
    saved = env.client.put(path, json=body, headers=with_key(who.admin))
    assert saved.status_code == 200
    rows = {row["event_kind"]: row for row in saved.json()["preferences"]}
    assert rows["alert"]["channels"]["email"] is False
    assert rows["service_alert"]["locked"] is True
    other = env.client.get(path, headers=who.engineer).json()["preferences"]
    assert {row["event_kind"] for row in other} == {
        "approval_requested",
        "alert",
        "report_sent",
        "quarantine_held",
    }
    assert next(r for r in other if r["event_kind"] == "alert")["channels"]["email"] is True
    refused = env.client.put(
        path,
        json={"preferences": [{"event_kind": "service_alert", "channels": {"email": False}}]},
        headers=with_key(who.engineer),
    )
    assert refused.status_code == 422


def add(env: Env, who: Setup, body: dict[str, object]) -> tuple[int, dict[str, object], str | None]:
    answer = env.client.post(f"{base(who.workspace)}/library-actions", json=body, headers=with_key(who.admin))
    return answer.status_code, answer.json(), answer.headers.get("ETag")


def test_library_add_edit_retire_and_versions(env: Env, database: Database) -> None:
    who = setup(database)
    with_cause(database, who.workspace)
    status, made, tag = add(env, who, action())
    assert (status, tag, made["version"]) == (201, '"1"', 1)
    assert add(env, who, action("check the LINK"))[0] == 409
    assert add(env, who, action(cause="unknown_cause"))[0] == 422
    path = f"{base(who.workspace)}/library-actions/{made['id']}"
    edited = env.client.patch(
        path, json={"owner": "RAN team"}, headers={**with_key(who.admin), "If-Match": '"1"'}
    )
    assert (edited.status_code, edited.json()["version"], edited.json()["owner"]) == (200, 2, "RAN team")
    stale = env.client.patch(
        path, json={"owner": "X team"}, headers={**with_key(who.admin), "If-Match": '"1"'}
    )
    assert stale.status_code == 412
    retired = env.client.post(f"{path}/retire", headers={**with_key(who.admin), "If-Match": '"2"'})
    assert retired.status_code == 200
    assert retired.json()["retired_at"] is not None
    gone = env.client.patch(
        path, json={"owner": "Y team"}, headers={**with_key(who.admin), "If-Match": '"3"'}
    )
    assert gone.status_code == 404
    listed = env.client.get(f"{base(who.workspace)}/library-actions", headers=who.admin).json()["data"]
    assert listed == []
    assert count(database, "SELECT count(*) FROM ai.action WHERE id = %s", UUID(str(made["id"]))) == 3


def test_another_workspace_sees_no_action_and_cannot_edit_it(env: Env, database: Database) -> None:
    first, second = setup(database), setup(database)
    with_cause(database, first.workspace)
    _, made, _ = add(env, first, action())
    path = f"{base(second.workspace)}/library-actions/{made['id']}"
    sent = {**with_key(second.admin), "If-Match": '"1"'}
    assert env.client.patch(path, json={"owner": "Z team"}, headers=sent).status_code == 404
    assert (
        env.client.get(f"{base(second.workspace)}/library-actions", headers=second.admin).json()["data"] == []
    )


def test_a_required_step_cannot_be_skipped_and_an_optional_one_can(env: Env, database: Database) -> None:
    who = setup(database)
    path = f"{base(who.workspace)}/setup"
    got = env.client.get(path, headers=who.admin)
    assert got.status_code == 200
    tag = got.headers["ETag"]
    required = env.client.patch(
        f"{path}/steps/connect_data", json={"skipped": True}, headers={**who.admin, "If-Match": tag}
    )
    assert required.status_code == 422
    skipped = env.client.patch(
        f"{path}/steps/action_library", json={"skipped": True}, headers={**who.admin, "If-Match": tag}
    )
    assert skipped.status_code == 200
    states = {s["key"]: s["state"] for s in skipped.json()["steps"]}
    assert states["action_library"] == "skipped"


# Settings, preferences, library and setup over HTTP against a real database.
