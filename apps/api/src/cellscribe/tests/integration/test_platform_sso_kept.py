from contextlib import contextmanager
from uuid import UUID

import pytest

from cellscribe.tests.integration import platform_tools as tools
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration
TYPED = "typed-in-the-form-9"
app_copy = contextmanager(tools.client_for)


def saved_body(space: UUID) -> dict[str, object]:
    return {
        "enabled": False,
        "protocol": "oidc",
        "provider_url": "https://login.company.example/realms/ops",
        "client_id": "cellscribe",
        "client_secret": TYPED,
        "domains": [f"{space.hex}.example"],
        "mappings": [{"group": "Engineers", "role": "engineer", "workspace_id": str(space)}],
    }


def test_saved_settings_survive_a_new_app_and_stay_inside_their_organisation(
    database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    org, spaces, boss = tools.organisation_with(database, ("single_sign_on",))
    other_org, _, other_boss = tools.organisation_with(database, ("single_sign_on",))
    headers = {**tools.keyed(boss.headers()), "If-Match": '"1"'}
    with app_copy(database, monkeypatch) as client:
        saved = client.put(f"/v1/organisations/{org}/sso", headers=headers, json=saved_body(spaces[0]))
        assert (saved.status_code, saved.headers["ETag"]) == (200, '"2"')
    with app_copy(database, monkeypatch) as again:
        found = again.get(f"/v1/organisations/{org}/sso", headers=boss.headers())
        assert (found.status_code, found.headers["ETag"]) == (200, '"2"')
        assert (found.json()["client_id"], found.json()["secret_set"]) == ("cellscribe", True)
        assert found.json()["domains"] == [f"{spaces[0].hex}.example"]
        assert TYPED not in found.text
        theirs = again.get(f"/v1/organisations/{other_org}/sso", headers=other_boss.headers())
        assert (theirs.json()["client_id"], theirs.json()["secret_set"]) == (None, False)
        assert again.get(f"/v1/organisations/{org}/sso", headers=other_boss.headers()).status_code == 404
    with database.admin() as conn:
        stored = conn.execute(
            "SELECT secret_enc FROM core.org_sso WHERE organisation_id = %s", (org,)
        ).fetchone()
    assert stored is not None
    sealed = stored[0]
    assert isinstance(sealed, bytes | memoryview)
    assert TYPED.encode() not in bytes(sealed)


def test_the_app_role_cannot_read_the_table_directly(database: Database) -> None:
    with database.admin() as conn:
        grants = conn.execute(
            "SELECT count(*) FROM information_schema.role_table_grants "
            "WHERE grantee = 'cs_app' AND table_schema = 'core' AND table_name = 'org_sso'"
        ).fetchone()
    assert grants == (0,)


# J5's settings kept in the database: they outlive an app copy, stay in their organisation, secret sealed.
