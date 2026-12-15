from uuid import UUID, uuid4

import httpx2
from fastapi.testclient import TestClient

from cellscribe.tests.integration.delivery_tools import Setup
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import headers_for


def key() -> dict[str, str]:
    return {"Idempotency-Key": str(uuid4())}


def propose(client: TestClient, setup: Setup, name: str) -> dict[str, object]:
    body = {"name": name, "audience": "internal", "members": [{"address": "a@example.com", "name": None}]}
    made = client.post(f"{setup.base}/recipient-lists", json=body, headers={**setup.admin, **key()})
    assert made.status_code == 201, made.text
    found: dict[str, object] = made.json()["change"]
    return found


def approve(
    client: TestClient, base: str, change: dict[str, object], headers: dict[str, str]
) -> httpx2.Response:
    approval = change["approval"]
    assert isinstance(approval, dict)
    body = {"decision": "approved", "content_hash": change["content_hash"]}
    return client.post(f"{base}/approvals/{approval['id']}/decision", json=body, headers={**headers, **key()})


def another_admin(database: Database, workspace: UUID) -> dict[str, str]:
    found, _ = headers_for(database, workspace, "workspace_admin")
    return found


# Helpers for the recipient-list approval tests over HTTP: propose a change, approve it as a given person.
