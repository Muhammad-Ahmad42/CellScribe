from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.hook_tools import (
    Edge,
    Signing,
    fresh,
    hook_app,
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
    return tmp_path_factory.mktemp("security51-dedupe")


@pytest.fixture(scope="module")
def edge() -> Edge:
    return Edge()


@pytest.fixture(scope="module")
def client(database: Database, root: Path, edge: Edge) -> Iterator[TestClient]:
    with TestClient(hook_app(database, KEY, root, edge), raise_server_exceptions=False) as found:
        yield found


def test_a_different_body_with_a_known_message_id_is_not_dropped(
    client: TestClient, edge: Edge, database: Database, root: Path
) -> None:
    key_id = fresh(client, edge)
    _, mailbox, address = mailbox_in_new_workspace(database)
    forged = message("predicted") + b"forged"
    genuine = message("predicted") + b"genuine"
    for body in (forged, genuine):
        assert post(client, address, body, Signing(key_id=key_id)).status_code == 202
    stored = [
        LocalStorage(root).path_for(StorageKey(str(row[5]))).read_bytes() for row in rows(database, mailbox)
    ]
    assert genuine in stored


# Shows that a first sender with a predicted Message-ID makes the genuine message vanish.
