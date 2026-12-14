from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.modules.intake.hook.reader import MAX_BODY
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.hook_tools import (
    HOOK_KEY,
    NOW,
    OLD_KEY,
    Edge,
    Signing,
    fresh,
    hook_app,
    hook_settings,
    mailbox_in_new_workspace,
    message,
    post,
    problem_shape,
    rows,
    signed_headers,
    use,
)
from cellscribe.tests.tokens import rsa_key

pytestmark = pytest.mark.integration

KEY = rsa_key()
URL = "/v1/hooks/mail-routing"


@pytest.fixture(scope="module")
def edge() -> Edge:
    return Edge()


@pytest.fixture(scope="module")
def client(database: Database, tmp_path_factory: pytest.TempPathFactory, edge: Edge) -> Iterator[TestClient]:
    root = tmp_path_factory.mktemp("hook-refusals")
    with TestClient(hook_app(database, KEY, root, edge), raise_server_exceptions=False) as found:
        yield found


def test_every_signature_failure_is_the_same_401(client: TestClient, edge: Edge, database: Database) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    with database.admin() as admin:
        before = admin.execute("SELECT count(*) FROM core.rate_limit").fetchone()
    body = message("sig")
    good = signed_headers(address, body, Signing(key_id=key_id))
    missing = {k: v for k, v in good.items() if k != "CellScribe-Auth-Results"}
    tampered = {**good, "CellScribe-Envelope-To": good["CellScribe-Envelope-To"] + "x"}
    attempts = [
        client.post(URL, content=body),
        post(client, address, body, Signing(key_id=key_id, stamp=NOW - 301)),
        post(client, address, body, Signing(key_id=key_id, stamp=NOW + 301)),
        client.post(URL, content=body + b"x", headers=good),
        client.post(URL, content=body, headers=tampered),
        post(client, address, body, Signing(key_id="edge-unknown")),
        post(client, address, body, Signing(key=OLD_KEY, key_id=key_id)),
        client.post(URL, content=body, headers=missing),
    ]
    shapes = [problem_shape(answer) for answer in attempts]
    with database.admin() as admin:
        counted = admin.execute("SELECT count(*) FROM core.rate_limit").fetchone()
    assert counted == before
    assert shapes[0][0] == 401
    assert all(shape == shapes[0] for shape in shapes)
    assert rows(database, mailbox) == []


def test_a_good_call_at_the_edge_of_the_window_passes(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    assert post(client, address, message("edge"), Signing(key_id=key_id, stamp=NOW - 300)).status_code == 202
    assert len(rows(database, mailbox)) == 1


def test_the_previous_key_works_during_rotation_and_a_removed_key_fails(
    client: TestClient, edge: Edge, database: Database
) -> None:
    current = fresh(client, edge, previous_key_id="edge-before", previous_secret=OLD_KEY)
    _, mailbox, address = mailbox_in_new_workspace(database)
    old = post(client, address, message("old"), Signing(key=OLD_KEY, key_id="edge-before"))
    new = post(client, address, message("new"), Signing(key=HOOK_KEY, key_id=current))
    assert (old.status_code, new.status_code) == (202, 202)
    assert len(rows(database, mailbox)) == 2
    use(client, edge, hook_settings(key_id=current))
    removed = post(client, address, message("old2"), Signing(key=OLD_KEY, key_id="edge-before"))
    assert removed.status_code == 401


def test_a_refused_message_that_is_too_large_is_413_by_header_and_by_count(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    body = message("big")
    headers = signed_headers(address, body, Signing(key_id=key_id))
    declared = client.post(URL, content=body, headers={**headers, "Content-Length": str(MAX_BODY + 1)})
    assert declared.status_code == 413

    def stream() -> Iterator[bytes]:
        for _ in range(MAX_BODY // 1048576 + 1):
            yield b"x" * 1048576

    counted = client.post(URL, content=stream(), headers=headers)
    assert counted.status_code == 413
    assert counted.headers["content-type"].startswith("application/problem+json")
    assert rows(database, mailbox) == []


def test_a_header_block_over_64_kib_is_413(client: TestClient, edge: Edge) -> None:
    key_id = fresh(client, edge)
    body = b"X-Pad: " + b"a" * 70000 + b"\r\n\r\nbody"
    assert post(client, "a@mail.example", body, Signing(key_id=key_id)).status_code == 413


# The hook's refusals: one 401 for every signature failure, key rotation, and the two size caps.
