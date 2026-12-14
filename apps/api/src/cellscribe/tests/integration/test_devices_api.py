from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.authz import registry
from cellscribe.core.config import Settings
from cellscribe.core.ids import uuid7
from cellscribe.core.releases import FLAGS, FlagName, flag_default
from cellscribe.main import create_app
from cellscribe.tests.integration import device_tools as tools
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        for name, value in tools.FIELD_ENV.items():
            patch.setenv(name, value)
        patch.setattr(registry, "is_released", tools.v1_released)
        app = create_app(Settings(environment="test", trusted_forwarders=()), tools.loader(database))
        with TestClient(app, raise_server_exceptions=False) as found:
            yield found


def test_a_code_enrols_a_phone_that_reads_its_session_until_it_is_revoked(
    client: TestClient, database: Database
) -> None:
    config = client.get("/v1/public/field-config")
    assert (config.status_code, config.json()["client_id"]) == (200, "cellscribe-field")
    workspace, admin_headers = tools.field_space(database)
    owner, field_headers = tools.field_person(database, workspace)
    key = uuid7().hex
    issued = tools.issue(client, workspace, admin_headers, owner, key)
    assert (issued.status_code, issued.headers["cache-control"]) == (201, "no-store")
    assert tools.issue(client, workspace, admin_headers, owner, key).json()["code"] is None
    refused_owner = tools.issue(client, workspace, admin_headers, uuid7())
    assert refused_owner.json()["errors"][0]["pointer"] == "/owner_id"
    code, token = issued.json()["code"], tools.new_token()
    made = tools.enrol(client, field_headers, code.lower().replace("-", " "), token)
    assert (made.status_code, made.json()["user"]["id"]) == (201, str(owner))
    again = tools.enrol(client, field_headers, code)
    assert (again.status_code, again.json()["type"]) == (422, "/problems/device-code-invalid")
    session = client.get("/v1/devices/me", headers=tools.device_headers(token)).json()
    on = sorted(n.value for n in FlagName if FLAGS[n].scope == "workspace" and flag_default(n))
    assert "field" in on
    assert (session["person"]["role"], session["flags"]) == ("field_engineer", on)
    old = client.get("/v1/devices/me", headers=tools.device_headers(token, "0.9.0"))
    assert (old.status_code, old.json()["min_app_version"]) == (426, "1.0.0")
    page = client.get(f"/v1/workspaces/{workspace}/devices", headers=admin_headers).json()
    assert (page["total"], page["data"][0]["state"], page["allowed_actions"]) == (1, "active", ["issue_code"])
    device = f"/v1/workspaces/{workspace}/devices/{made.json()['device_id']}"
    assert client.delete(device, headers=admin_headers).status_code == 204
    gone = client.get("/v1/devices/me", headers=tools.device_headers(token))
    assert (gone.status_code, gone.json()["type"]) == (401, "/problems/device-revoked")
    assert client.delete(device, headers=admin_headers).status_code == 404
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT action FROM audit.event WHERE workspace_id = %s AND action LIKE 'device.%%' ORDER BY seq",
            (workspace,),
        ).fetchall()
    assert [row[0] for row in rows] == ["device.code_issued", "device.enrolled", "device.revoked"]


def test_enrolment_refuses_old_sign_ins_and_other_people_and_tokens_stay_in_their_workspace(
    client: TestClient, database: Database
) -> None:
    workspace, admin_headers = tools.field_space(database)
    owner, _ = tools.field_person(database, workspace)
    _, someone_else = tools.field_person(database, workspace)
    _, stale = tools.field_person(database, workspace, signed_in_ago=900)
    code = tools.issue(client, workspace, admin_headers, owner).json()["code"]
    assert tools.enrol(client, someone_else, code).json()["type"] == "/problems/device-code-other-person"
    assert tools.enrol(client, stale, code).json()["type"] == "/problems/sign-in-too-old"
    assert tools.enrol(client, admin_headers, code).status_code == 401
    unknown = client.get("/v1/devices/me", headers=tools.device_headers(tools.new_token()))
    assert (unknown.status_code, unknown.json()["type"]) == (401, "/problems/unauthenticated")
    _, _, token, device_id = tools.enrolled_phone(client, database)
    other, other_admin = tools.field_space(database)
    assert client.get(f"/v1/workspaces/{other}/devices", headers=other_admin).json()["total"] == 0
    stolen = client.delete(f"/v1/workspaces/{other}/devices/{device_id}", headers=other_admin)
    assert stolen.status_code == 404
    with database.admin() as admin:
        admin.execute(
            "UPDATE field.device SET last_used_at = now() - interval '31 days' WHERE id = %s", (device_id,)
        )
    expired = client.get("/v1/devices/me", headers=tools.device_headers(token))
    assert expired.json()["type"] == "/problems/device-expired"


def test_sign_out_and_an_ended_membership_revoke_the_token(client: TestClient, database: Database) -> None:
    _, _, token, _ = tools.enrolled_phone(client, database)
    assert client.post("/v1/devices/me/sign-out", headers=tools.device_headers(token)).status_code == 204
    repeat = client.post("/v1/devices/me/sign-out", headers=tools.device_headers(token))
    assert (repeat.status_code, repeat.json()["type"]) == (401, "/problems/device-revoked")
    workspace, _, second, device_id = tools.enrolled_phone(client, database)
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.membership SET ended_at = now() WHERE workspace_id = %s AND user_id = "
            "(SELECT user_id FROM field.device WHERE id = %s)",
            (workspace, device_id),
        )
    ended = client.get("/v1/devices/me", headers=tools.device_headers(second))
    assert (ended.status_code, ended.json()["type"]) == (401, "/problems/device-revoked")


# Device API tests (batch 5.9): code, enrolment, session, version floor, revoke, sign-out, expiry, isolation.
