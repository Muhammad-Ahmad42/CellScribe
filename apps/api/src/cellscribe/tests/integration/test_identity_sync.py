import asyncio
import json

import httpx2
import pytest
from pydantic import SecretStr

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.integrations.keycloak.client import KeycloakClient
from cellscribe.integrations.keycloak.jobs import KEYCLOAK_SERVICE, KINDS
from cellscribe.integrations.keycloak.settings import KeycloakSettings
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import person
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import enqueue_platform, job_row, work_once
from cellscribe.tests.tokens import ISSUER

pytestmark = pytest.mark.integration


def settings() -> KeycloakSettings:
    return KeycloakSettings(
        client_id="cellscribe-identity-sync",
        secret=SecretStr("not-a-real-secret"),
        admin_url="http://keycloak.test",
        issuer=ISSUER,
    )


def client_with(calls: list[tuple[str, str, str]], user_answer: int) -> KeycloakClient:
    def handle(request: httpx2.Request) -> httpx2.Response:
        body = request.content.decode() if request.content else ""
        calls.append((request.method, request.url.path, body))
        if request.url.path.endswith("/token"):
            return httpx2.Response(200, json={"access_token": "t"})
        if request.method == "PUT":
            return httpx2.Response(user_answer)
        return httpx2.Response(204)

    return KeycloakClient(settings(), httpx2.MockTransport(handle))


def registry() -> JobRegistry:
    found = JobRegistry()
    for kind in KINDS:
        found.register(kind)
    return found


def deactivated_person(database: Database, *, issuer: str | None = None) -> tuple[str, str]:
    with database.admin() as admin:
        organisation = seed.organisation(admin)
        user, subject, _ = person(admin)
        if issuer is not None:
            admin.execute("UPDATE core.app_user SET issuer = %s WHERE id = %s", (issuer, user))
        admin.execute(
            "INSERT INTO core.deactivation (organisation_id, user_id, disabled_account) "
            "VALUES (%s, %s, true)",
            (organisation, user),
        )
    return str(user), subject


def audited(database: Database, user: str) -> list[tuple[str, object]]:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT action, detail FROM audit.platform_event WHERE target = %s ORDER BY seq",
            (f"user:{user}",),
        ).fetchall()
    return [(str(action), detail) for action, detail in rows]


def run(database: Database, user: str, client: KeycloakClient) -> tuple[bool, ...]:
    job = enqueue_platform(database, "identity_sync", json.dumps({"user_id": user, "enabled": False}))
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET run_after = now() + interval '1 hour' "
            "WHERE id <> %s AND done_at IS NULL AND failed_at IS NULL",
            (job,),
        )
    assert asyncio.run(work_once(database, registry(), "platform", {KEYCLOAK_SERVICE: client}))
    row = job_row(database, job)
    return (bool(row[2]), bool(row[3]))


def test_a_deactivated_person_is_disabled_then_logged_out(database: Database) -> None:
    calls: list[tuple[str, str, str]] = []
    user, subject = deactivated_person(database)
    assert run(database, user, client_with(calls, 204)) == (True, False)
    assert [(method, path) for method, path, _ in calls[1:]] == [
        ("PUT", f"/admin/realms/cellscribe/users/{subject}"),
        ("POST", f"/admin/realms/cellscribe/users/{subject}/logout"),
    ]
    assert json.loads(calls[1][2]) == {"enabled": False}
    assert audited(database, user) == [("identity_sync.applied", {"enabled": False})]


def test_a_missing_account_ends_quietly_and_another_issuer_is_left_alone(database: Database) -> None:
    calls: list[tuple[str, str, str]] = []
    user, _ = deactivated_person(database)
    assert run(database, user, client_with(calls, 404)) == (True, False)
    assert [method for method, _, _ in calls] == ["POST", "PUT"]
    assert audited(database, user) == [("identity_sync.account_missing", {"enabled": False})]
    other: list[tuple[str, str, str]] = []
    foreign, _ = deactivated_person(database, issuer="https://elsewhere.example/realms/x")
    assert run(database, foreign, client_with(other, 204)) == (True, False)
    assert other == []
    assert audited(database, foreign) == [("identity_sync.not_managed", {"enabled": False})]


def test_a_person_who_is_gone_is_audited_without_calling_keycloak(database: Database) -> None:
    calls: list[tuple[str, str, str]] = []
    gone = str(uuid7())
    assert run(database, gone, client_with(calls, 204)) == (True, False)
    assert calls == []
    assert audited(database, gone) == [("identity_sync.person_gone", {"enabled": None})]


# identity_sync against a mock Keycloak: disable then logout, a missing account, and another issuer.
