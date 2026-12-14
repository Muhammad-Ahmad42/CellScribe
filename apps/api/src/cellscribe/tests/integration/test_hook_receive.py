import hashlib
from collections.abc import AsyncIterable, Iterator
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.config import Settings
from cellscribe.core.ids import uuid7
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.main import create_app
from cellscribe.modules.intake.hook.settings import HookRuntime
from cellscribe.tests.integration.access_app import loader_for
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.hook_tools import (
    LINK_KEY,
    Clock,
    Edge,
    Signing,
    fresh,
    hook_app,
    hook_settings,
    jobs,
    mailbox_in_new_workspace,
    message,
    post,
    rows,
)
from cellscribe.tests.tokens import rsa_key

pytestmark = pytest.mark.integration

KEY = rsa_key()


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("hook-storage")


@pytest.fixture(scope="module")
def edge() -> Edge:
    return Edge()


@pytest.fixture(scope="module")
def client(database: Database, root: Path, edge: Edge) -> Iterator[TestClient]:
    with TestClient(hook_app(database, KEY, root, edge), raise_server_exceptions=False) as found:
        yield found


def test_a_signed_message_is_stored_once_with_one_object_and_one_job(
    client: TestClient, edge: Edge, database: Database, root: Path
) -> None:
    key_id = fresh(client, edge)
    workspace, mailbox, address = mailbox_in_new_workspace(database)
    body = message("one")
    for _ in range(2):
        answer = post(client, address.upper(), body, Signing(key_id=key_id))
        assert (answer.status_code, answer.content) == (202, b"")
    found = rows(database, mailbox)
    assert len(found) == 1
    ident, from_addr, envelope_to, auth, headers, raw_key, owner, message_id = found[0]
    assert (from_addr, envelope_to, owner, message_id) == (
        "billing@sender.example",
        address,
        workspace,
        "<one@sender.example>",
    )
    assert auth == {
        "results": "mx.example; dmarc=pass",
        "envelope_from": "",
        "key_id": key_id,
        "body_sha256": hashlib.sha256(body).hexdigest(),
    }
    assert isinstance(headers, dict)
    assert "subject" not in headers
    path = LocalStorage(root).path_for(StorageKey(str(raw_key)))
    assert path.read_bytes() == body
    queued = jobs(database, ident)
    assert [(kind, payload, ws) for kind, payload, ws, _ in queued] == [
        ("gate", {"message_id": str(ident)}, workspace)
    ]


def test_empty_auth_results_and_envelope_from_arrive_as_empty_strings(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    assert post(client, address, message("empty"), Signing(key_id=key_id, auth="")).status_code == 202
    auth = rows(database, mailbox)[0][3]
    assert auth == {
        "results": "",
        "envelope_from": "",
        "key_id": key_id,
        "body_sha256": hashlib.sha256(message("empty")).hexdigest(),
    }


def test_a_message_that_cannot_be_parsed_is_still_stored(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    body = b"\xff\xfe\x00 not a message at all"
    assert post(client, address, body, Signing(key_id=key_id)).status_code == 202
    found = rows(database, mailbox)
    assert len(found) == 1
    assert found[0][1] == ""
    assert str(found[0][7]).startswith("<sha256:")


def test_an_unknown_or_disconnected_address_gets_202_and_writes_nothing(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database, "disconnected")
    assert post(client, address, message("gone"), Signing(key_id=key_id)).status_code == 202
    stranger = f"nobody-{uuid4()}@mail.example"
    assert post(client, stranger, message("x"), Signing(key_id=key_id)).status_code == 202
    assert rows(database, mailbox) == []
    with database.admin() as admin:
        count = admin.execute(
            "SELECT count(*) FROM intake.mail_message WHERE internet_message_id LIKE '<gone@%'"
        )
        assert count.fetchone() == (0,)


def test_a_paused_mailbox_still_receives(client: TestClient, edge: Edge, database: Database) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database, "paused")
    assert post(client, address, message("paused"), Signing(key_id=key_id)).status_code == 202
    assert len(rows(database, mailbox)) == 1


def test_one_workspaces_address_never_writes_to_another(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    first, mailbox_a, address_a = mailbox_in_new_workspace(database)
    second, mailbox_b, _ = mailbox_in_new_workspace(database)
    assert post(client, address_a, message("same"), Signing(key_id=key_id)).status_code == 202
    assert [row[6] for row in rows(database, mailbox_a)] == [first]
    assert rows(database, mailbox_b) == []
    with database.admin() as admin:
        found = admin.execute("SELECT count(*) FROM intake.mail_message WHERE workspace_id = %s", (second,))
        assert found.fetchone() == (0,)


def test_the_limit_answers_429_before_any_lookup_or_write(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge, workspace_limit=1)
    _, mailbox, address = mailbox_in_new_workspace(database)
    assert post(client, f"x-{uuid7()}@mail.example", message("a"), Signing(key_id=key_id)).status_code == 202
    assert post(client, address, message("b"), Signing(key_id=key_id)).status_code == 202
    answer = post(client, address, message("b2"), Signing(key_id=key_id))
    assert answer.status_code == 429
    assert 1 <= int(answer.headers["retry-after"]) <= 3600
    assert len(rows(database, mailbox)) == 1
    limited = fresh(client, edge, recipient_limit=1)
    _, mailbox, address = mailbox_in_new_workspace(database)
    assert post(client, address, message("c"), Signing(key_id=limited)).status_code == 202
    assert post(client, address, message("d"), Signing(key_id=limited)).status_code == 429
    assert len(rows(database, mailbox)) == 1


def test_the_hook_is_unavailable_without_its_settings(database: Database, root: Path) -> None:
    app = create_app(Settings(environment="test", trusted_forwarders=()), loader_for(database, KEY))
    with TestClient(app, raise_server_exceptions=False) as bare:
        answer = post(bare, "a@mail.example", message("z"))
    assert answer.status_code == 503


class FailingStorage(LocalStorage):
    async def put_stream(
        self, key: StorageKey, chunks: AsyncIterable[bytes], *, overwrite: bool = False
    ) -> int:
        raise OSError("disk full")


def test_a_storage_failure_is_503_and_keeps_nothing(database: Database, root: Path) -> None:
    storage = StorageRuntime(FailingStorage(root), LinkSigner(LINK_KEY))
    app = create_app(
        Settings(environment="test", trusted_forwarders=()),
        loader_for(database, KEY),
        lambda: storage,
        lambda: HookRuntime(hook_settings(key_id=f"edge-{uuid7().hex[:12]}"), Clock()),
    )
    _, mailbox, address = mailbox_in_new_workspace(database)
    with TestClient(app, raise_server_exceptions=False) as failing:
        key_id = app.state.hook.settings.key_id
        answer = post(failing, address, message("disk"), Signing(key_id=key_id))
    assert answer.status_code == 503
    assert rows(database, mailbox) == []


# The hook against a real database: stored once, queued once, no leaks across workspaces, limits and pauses.
