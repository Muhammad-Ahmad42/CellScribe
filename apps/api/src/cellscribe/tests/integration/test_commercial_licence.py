import base64
import json
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import UUID

import httpx2
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi.testclient import TestClient

from cellscribe.core.licence.verify import canonical_bytes
from cellscribe.tests.integration import platform_tools as tools
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration
NOW = datetime.now(UTC).replace(microsecond=0)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from tools.client_for(database, patch)


def encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def public_of(key: Ed25519PrivateKey) -> str:
    raw = key.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)
    return encode(raw)


def licence(key: Ed25519PrivateKey, customer: str, issued: datetime, expires: datetime) -> bytes:
    payload = {
        "licence_id": f"L-{issued.timestamp():.0f}",
        "customer": customer,
        "issued_at": issued.isoformat(),
        "expires_at": expires.isoformat(),
        "limits": {"cells": 5000, "workspaces": 10},
        "features": ["ask", "single_sign_on"],
    }
    signature = encode(key.sign(canonical_bytes(payload)))
    return json.dumps({"payload": payload, "signature": signature}).encode()


def name_of(database: Database, org: UUID) -> str:
    with database.admin() as conn:
        found = conn.execute("SELECT name FROM core.organisation WHERE id = %s", (org,)).fetchone()
    assert found is not None
    return str(found[0])


def upload(client: TestClient, org: UUID, who: tools.Who, data: bytes) -> httpx2.Response:
    files = {"file": ("licence.json", data, "application/json")}
    return client.post(f"/v1/organisations/{org}/licence", headers=who.headers(), files=files)


def test_an_installed_licence_replaces_the_one_in_force_and_the_old_file_is_kept(
    client: TestClient, database: Database, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    org, spaces, boss = tools.organisation_with(database, ("plans_and_licence",))
    customer = name_of(database, org)
    key = Ed25519PrivateKey.generate()
    path = tmp_path / "licence.json"
    path.write_bytes(licence(key, customer, NOW - timedelta(days=30), NOW + timedelta(days=200)))
    monkeypatch.setenv("CELLSCRIBE_LICENCE_PATH", str(path))
    monkeypatch.setenv("CELLSCRIBE_LICENCE_PUBLIC_KEY", public_of(key))
    url = f"/v1/organisations/{org}/licence"
    now = client.get(url, headers=boss.headers()).json()
    assert (now["licence"]["state"], now["licence"]["licensed_to"], now["allowed_actions"]) == (
        "valid",
        customer,
        ["upload"],
    )
    assert now["licence"]["limits"] == {"cells": 5000, "workspaces": 10}
    newer = licence(key, customer, NOW, NOW + timedelta(days=500))
    done = upload(client, org, boss, newer)
    assert (done.status_code, done.json()["licence"]["state"]) == (201, "valid")
    assert path.read_bytes() == newer
    assert len(list(tmp_path.glob("licence.json.*.previous"))) == 1
    with database.admin() as conn:
        seen = conn.execute(
            "SELECT action FROM audit.org_event WHERE organisation_id = %s", (org,)
        ).fetchall()
    assert [each[0] for each in seen] == ["licence.installed"]
    assert spaces


def test_a_licence_is_refused_when_older_forged_for_another_organisation_or_not_a_licence(
    client: TestClient, database: Database, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    org, _, boss = tools.organisation_with(database, ("plans_and_licence",))
    customer = name_of(database, org)
    key, forger = Ed25519PrivateKey.generate(), Ed25519PrivateKey.generate()
    path = tmp_path / "licence.json"
    first = licence(key, customer, NOW - timedelta(days=1), NOW + timedelta(days=100))
    path.write_bytes(first)
    monkeypatch.setenv("CELLSCRIBE_LICENCE_PATH", str(path))
    monkeypatch.setenv("CELLSCRIBE_LICENCE_PUBLIC_KEY", public_of(key))
    older = upload(
        client, org, boss, licence(key, customer, NOW - timedelta(days=60), NOW + timedelta(days=900))
    )
    assert older.json()["type"] == "/problems/licence-older"
    forged = upload(client, org, boss, licence(forger, customer, NOW, NOW + timedelta(days=900)))
    assert forged.json()["type"] == "/problems/licence-signature-invalid"
    other = upload(client, org, boss, licence(key, "Someone Else", NOW, NOW + timedelta(days=900)))
    assert other.json()["type"] == "/problems/licence-wrong-organisation"
    assert upload(client, org, boss, b'{"hello": 1}').json()["type"] == "/problems/licence-malformed"
    assert upload(client, org, boss, b"not json").status_code == 415
    assert upload(client, org, boss, b" " * 1_100_000).status_code == 413
    assert path.read_bytes() == first


def test_licence_states_follow_the_expiry_and_only_a_licence_manager_in_the_organisation_may_install(
    client: TestClient, database: Database, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    org, spaces, boss = tools.organisation_with(database, ("plans_and_licence",))
    customer = name_of(database, org)
    key = Ed25519PrivateKey.generate()
    path = tmp_path / "licence.json"
    monkeypatch.setenv("CELLSCRIBE_LICENCE_PATH", str(path))
    monkeypatch.setenv("CELLSCRIBE_LICENCE_PUBLIC_KEY", public_of(key))
    url = f"/v1/organisations/{org}/licence"
    assert client.get(url, headers=boss.headers()).json()["licence"] is None
    for expires, state in (
        (NOW + timedelta(days=10), "expiring"),
        (NOW - timedelta(days=5), "grace"),
        (NOW - timedelta(days=45), "read_only"),
    ):
        path.write_bytes(licence(key, customer, NOW - timedelta(days=400), expires))
        assert client.get(url, headers=boss.headers()).json()["licence"]["state"] == state
    lead = tools.member_of(database, spaces[0], "workspace_admin")
    assert client.get(url, headers=lead.headers()).status_code == 403
    assert upload(client, org, lead, b"{}").status_code == 403
    stranger = tools.organisation_with(database, ("plans_and_licence",))[2]
    assert client.get(url, headers=stranger.headers()).status_code == 404


def test_the_deployment_reads_the_install_and_says_when_no_model_is_set_up(
    client: TestClient, database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    org, _, boss = tools.organisation_with(database, ("self_hosted",))
    url = f"/v1/organisations/{org}/deployment"
    monkeypatch.setenv("CELLSCRIBE_VERSION", "1.4.2")
    monkeypatch.delenv("CELLSCRIBE_MODEL_RUNTIME", raising=False)
    missing = client.get(url, headers=boss.headers())
    assert (missing.status_code, missing.json()["type"]) == (503, "/problems/self-hosted-model-not-set-up")
    monkeypatch.setenv("CELLSCRIBE_MODEL_PRIMARY", "Gemma 4")
    monkeypatch.setenv("CELLSCRIBE_MODEL_RUNTIME", "ollama")
    found = client.get(url, headers=boss.headers()).json()
    assert (found["version"], found["mode"], found["model"], found["updates"]) == (
        "1.4.2",
        "connected",
        {"name": "Gemma 4", "runtime": "ollama"},
        [],
    )
    assert found["stale"] is True
    off, _, off_boss = tools.organisation_with(database, (), off=("self_hosted",))
    assert client.get(f"/v1/organisations/{off}/deployment", headers=off_boss.headers()).status_code == 404


# J19 and J17 end to end: install checks, the four states from the expiry, and the install's facts.
