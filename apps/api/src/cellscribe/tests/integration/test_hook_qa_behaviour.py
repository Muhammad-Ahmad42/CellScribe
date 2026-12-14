import logging
from collections.abc import Iterator
from pathlib import Path
from urllib.parse import quote

import pytest
from fastapi.testclient import TestClient

from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.modules.intake.hook.reader import MAX_BODY
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.hook_tools import (
    Edge,
    Signing,
    fresh,
    hook_app,
    jobs,
    mailbox_in_new_workspace,
    message,
    post,
    problem_shape,
    rows,
    sign,
    signed_headers,
)
from cellscribe.tests.tokens import rsa_key

pytestmark = pytest.mark.integration

KEY = rsa_key()
URL = "/v1/hooks/mail-routing"


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("hook-qa")


@pytest.fixture(scope="module")
def edge() -> Edge:
    return Edge()


@pytest.fixture(scope="module")
def client(database: Database, root: Path, edge: Edge) -> Iterator[TestClient]:
    with TestClient(hook_app(database, KEY, root, edge), raise_server_exceptions=False) as found:
        yield found


def test_hook_to_header_naming_another_workspace_never_redirects_the_write(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    first, mailbox_a, address_a = mailbox_in_new_workspace(database)
    _, mailbox_b, address_b = mailbox_in_new_workspace(database)
    lines = ["From: a@s.example", f"To: {address_b}", f"Cc: {address_b}", "Message-ID: <t1@s.example>"]
    body = ("\r\n".join(lines) + "\r\n\r\nx").encode()
    assert post(client, address_a, body, Signing(key_id=key_id)).status_code == 202
    assert [row[6] for row in rows(database, mailbox_a)] == [first]
    assert rows(database, mailbox_b) == []


def test_hook_same_message_id_in_two_workspaces_makes_two_rows_and_two_objects(
    client: TestClient, edge: Edge, database: Database, root: Path
) -> None:
    key_id = fresh(client, edge)
    _, mailbox_a, address_a = mailbox_in_new_workspace(database)
    _, mailbox_b, address_b = mailbox_in_new_workspace(database)
    body = message("shared-id")
    for address in (address_a, address_b):
        assert post(client, address, body, Signing(key_id=key_id)).status_code == 202
    keys = {rows(database, mailbox)[0][5] for mailbox in (mailbox_a, mailbox_b)}
    assert len(keys) == 2
    for key in keys:
        assert LocalStorage(root).path_for(StorageKey(str(key))).read_bytes() == body


def test_hook_a_repeat_with_other_bytes_is_a_new_message_and_the_same_bytes_are_not(
    client: TestClient, edge: Edge, database: Database, root: Path
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    first, second = message("dup"), message("dup") + b"changed"
    for body in (first, second, first, second):
        assert post(client, address, body, Signing(key_id=key_id)).status_code == 202
    found = rows(database, mailbox)
    assert len(found) == 2
    stored = {LocalStorage(root).path_for(StorageKey(str(row[5]))).read_bytes() for row in found}
    assert stored == {first, second}
    assert all(len(jobs(database, row[0])) == 1 for row in found)
    assert any(str(row[7]).startswith("<sha256:") for row in found)


def test_hook_hostile_envelope_values_never_give_a_500(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    for index, hostile in enumerate(("%00", "%ff%fe", "%zz", "%", "a%00b")):
        body = message(f"h{index}")
        headers = signed_headers(address, body, Signing(key_id=key_id, auth=""))
        headers["CellScribe-Auth-Results"] = hostile
        fields = {
            "timestamp": headers["CellScribe-Timestamp"],
            "key_id": key_id,
            "envelope_from": "",
            "envelope_to": headers["CellScribe-Envelope-To"],
            "auth_results": hostile,
        }
        headers["CellScribe-Signature"] = sign("hook-secret-for-tests-0123456789-abcdef", fields, body)
        assert client.post(URL, content=body, headers=headers).status_code == 202
    assert len(rows(database, mailbox)) == 5


def test_hook_nul_bytes_in_headers_are_stored_clean(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    body = b"From: a@s.example\r\nSubject: bad\x00subject\r\nMessage-ID: <nul@s.example>\r\n\r\nx"
    assert post(client, address, body, Signing(key_id=key_id)).status_code == 202
    headers = rows(database, mailbox)[0][4]
    assert isinstance(headers, dict)
    assert "subject" not in headers


def test_hook_header_text_never_reaches_the_logs(
    client: TestClient, edge: Edge, database: Database, caplog: pytest.LogCaptureFixture
) -> None:
    key_id = fresh(client, edge)
    _, _, address = mailbox_in_new_workspace(database)
    body = b"From: a@s.example\r\nSubject: TOPSECRETSUBJECT\r\nMessage-ID: <log@s.example>\r\n\r\nx"
    with caplog.at_level(logging.DEBUG):
        post(client, address, body, Signing(key_id=key_id))
        post(client, address, body + b"tamper", Signing(key_id=key_id))
    assert "TOPSECRETSUBJECT" not in caplog.text


def test_hook_the_429_has_a_problem_body_and_no_row(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge, workspace_limit=1)
    _, mailbox, address = mailbox_in_new_workspace(database)
    post(client, address, message("q1"), Signing(key_id=key_id))
    answer = post(client, address, message("q2"), Signing(key_id=key_id))
    assert answer.status_code == 429
    assert answer.headers["content-type"].startswith("application/problem+json")
    assert int(answer.headers["retry-after"]) >= 1
    assert len(rows(database, mailbox)) == 1


def test_hook_a_refused_signature_does_not_use_up_a_rate_limit(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge, workspace_limit=1)
    _, mailbox, address = mailbox_in_new_workspace(database)
    for _ in range(3):
        bad = post(client, address, message("r"), Signing(key_id=key_id, key="x" * 40))
        assert bad.status_code == 401
    assert post(client, address, message("r2"), Signing(key_id=key_id)).status_code == 202
    assert len(rows(database, mailbox)) == 1


def test_hook_boundary_sizes_are_accepted_and_one_over_is_413(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    head = b"Message-ID: <big@s.example>\r\nX-Pad: "
    exact = head + b"a" * (MAX_BODY - len(head))
    assert len(exact) == MAX_BODY
    fits = b"Subject: x\r\n\r\n" + b"a" * (MAX_BODY - 14)
    assert post(client, address, fits, Signing(key_id=key_id)).status_code == 202
    over = exact + b"a"
    assert post(client, address, over, Signing(key_id=key_id)).status_code == 413
    pad = b"X-Pad: " + b"a" * (65536 - 7)
    ok = pad + b"\r\n\r\nbody"
    assert post(client, address, ok, Signing(key_id=key_id)).status_code == 202
    too = pad + b"a" + b"\r\n\r\nbody"
    assert post(client, address, too, Signing(key_id=key_id)).status_code == 413
    assert len(rows(database, mailbox)) == 2


def test_hook_the_413_is_answered_before_the_signature_and_matches_the_contract(
    client: TestClient,
) -> None:
    answer = client.post(URL, content=b"a" * (MAX_BODY + 1))
    status, _, body = problem_shape(answer)
    assert status == 413
    assert body["type"] == "/problems/message-too-large"


def test_hook_non_ascii_signed_headers_are_401_not_500(client: TestClient, edge: Edge) -> None:
    fresh(client, edge)
    headers = [
        (b"CellScribe-Timestamp", b"1794971520"),
        (b"CellScribe-Key-Id", "edgeé".encode("latin-1")),
        (b"CellScribe-Envelope-From", b""),
        (b"CellScribe-Envelope-To", quote("a@mail.example").encode()),
        (b"CellScribe-Auth-Results", b""),
        (b"CellScribe-Signature", b"v1=" + b"0" * 64),
    ]
    assert client.post(URL, content=b"x", headers=headers).status_code == 401


def test_hook_only_post_is_routed_and_nothing_else_answers_422(client: TestClient) -> None:
    assert client.get(URL).status_code in (404, 405)
    answer = client.post(URL, content=b"", headers={"Content-Type": "application/json"})
    assert answer.status_code == 401


# QA checks of the hook: tenancy, duplicates, hostile values, limits, sizes and logs.
