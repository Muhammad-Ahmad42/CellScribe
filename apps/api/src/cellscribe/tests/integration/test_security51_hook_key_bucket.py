from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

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
KEY_LIMIT = 3


@pytest.fixture(scope="module")
def edge() -> Edge:
    return Edge()


@pytest.fixture(scope="module")
def client(database: Database, tmp_path_factory: pytest.TempPathFactory, edge: Edge) -> Iterator[TestClient]:
    root = tmp_path_factory.mktemp("security51-hook-key")
    with TestClient(hook_app(database, KEY, root, edge), raise_server_exceptions=False) as found:
        yield found


def test_random_recipients_cannot_exhaust_the_key_budget_of_real_mailboxes(
    client: TestClient, edge: Edge, database: Database
) -> None:
    key_id = fresh(client, edge, key_limit=KEY_LIMIT)
    _, mailbox, address = mailbox_in_new_workspace(database)
    how = Signing(key_id=key_id)
    for number in range(KEY_LIMIT):
        flood = post(client, f"nobody-{number}-{key_id}@mail.example", message(f"flood{number}"), how)
        assert flood.status_code == 202
    real = post(client, address, message("real"), how)
    assert real.status_code == 202
    assert len(rows(database, mailbox)) == 1


# Shows that unknown recipients use up the shared hook-key bucket and block a real mailbox.
