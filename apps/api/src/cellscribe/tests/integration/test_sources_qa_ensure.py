import asyncio
from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.intake.sources.service import ensure_sources
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.sources_tools import KEY, new_space

pytestmark = pytest.mark.integration
COUNT = "SELECT kind, name, mailbox_id FROM intake.source WHERE workspace_id = %s ORDER BY kind, created_at"
MESSAGE = "INSERT INTO intake.mail_thread (id, workspace_id, mailbox_id, thread_key) VALUES (%s, %s, %s, %s)"
BODY = (
    "INSERT INTO intake.mail_message (id, workspace_id, thread_id, mailbox_id, internet_message_id, "
    "from_addr, received_at, auth, headers, raw_key, envelope_to) VALUES (%s, %s, %s, %s, %s, 'a@b.example', "
    "%s::timestamptz, '{}'::jsonb, '{}'::jsonb, %s, 'x@y.example')"
)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


async def ensure(database: Database, workspace: UUID) -> None:
    async with (
        sessions(database) as pool,
        open_transaction(pool, workspace_id=workspace, user_id=None) as session,
    ):
        await ensure_sources(session)


def test_sources_qa_ensure_skips_a_non_routing_mailbox_and_keeps_an_existing_source(
    database: Database,
) -> None:
    space = new_space(database)
    other = uuid7()
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO intake.mailbox (id, workspace_id, kind, address) VALUES (%s, %s, 'imap', %s)",
            (other, space.workspace, f"box-{other}@mail.example.com"),
        )
        admin.execute("UPDATE intake.source SET name = 'Renamed' WHERE id = %s", (space.mailbox_source,))
    asyncio.run(ensure(database, space.workspace))
    asyncio.run(ensure(database, space.workspace))
    with database.admin() as admin:
        rows = admin.execute(COUNT, (space.workspace,)).fetchall()
    assert sorted((str(r[0]), str(r[1])) for r in rows) == [("mailbox", "Renamed"), ("upload", "Uploads")]
    assert all(str(r[2]) != str(other) for r in rows)


def test_sources_qa_ensure_adds_a_source_for_a_second_routing_mailbox(database: Database) -> None:
    space = new_space(database)
    second = uuid7()
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO intake.mailbox (id, workspace_id, address) VALUES (%s, %s, %s)",
            (second, space.workspace, f"two-{second}@mail.example.com"),
        )
    asyncio.run(ensure(database, space.workspace))
    with database.admin() as admin:
        kinds = [str(r[0]) for r in admin.execute(COUNT, (space.workspace,)).fetchall()]
    assert kinds == ["mailbox", "mailbox", "upload"]


def test_sources_qa_the_mailbox_shows_its_newest_message_time(client: TestClient, database: Database) -> None:
    space = new_space(database)
    with database.admin() as admin:
        moments = ("2026-12-01T05:00:00Z", "2026-12-03T06:30:00Z", "2026-12-02T01:00:00Z")
        for index, moment in enumerate(moments):
            thread = uuid7()
            admin.execute(MESSAGE, (thread, space.workspace, space.mailbox, f"t{index}"))
            row = (uuid7(), space.workspace, thread, space.mailbox, f"<m{index}@x>", moment, f"k{uuid7()}")
            admin.execute(BODY, row)
    url = f"/v1/workspaces/{space.workspace}"
    (box,) = client.get(f"{url}/mailboxes", headers=space.engineer).json()["data"]
    assert box["last_received_at"].startswith("2026-12-03T06:30:00")
    (source,) = client.get(f"{url}/sources", headers=space.admin).json()["data"]
    assert source["mailbox"]["last_received_at"].startswith("2026-12-03T06:30:00")


# QA checks of ensure_sources and of the mailbox's last email time.
