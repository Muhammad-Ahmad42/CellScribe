import hashlib
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.harness import Admin, Database, bootstrap

SCRATCH = "cellscribe_p51_scratch"
MESSAGE = (
    "INSERT INTO intake.mail_message (id, workspace_id, thread_id, mailbox_id, internet_message_id, "
    "from_addr, received_at, auth, raw_key) VALUES (%s, %s, %s, %s, %s, 'a@example.com', "
    "now() - %s::interval, '{}', 'raw')"
)


@dataclass(frozen=True)
class Chain:
    workspace: UUID
    source: UUID
    mailbox: UUID
    thread: UUID
    message: UUID
    file: UUID
    load: UUID
    attachment: UUID


@contextmanager
def scratch_database(database: Database, name: str = SCRATCH) -> Iterator[str]:
    with database.admin() as admin:
        admin.execute(f"CREATE DATABASE {name}")
    try:
        bootstrap(database, name)
        yield name
    finally:
        with database.admin() as admin:
            admin.execute(f"DROP DATABASE {name} WITH (FORCE)")


def new_workspace(admin: Admin) -> UUID:
    return seed.workspace(admin, seed.organisation(admin))


def add_chain(admin: Admin, workspace: UUID | None = None, age: str = "0 seconds") -> Chain:
    ws = workspace or new_workspace(admin)
    ids = {name: uuid7() for name in ("source", "mailbox", "thread", "message", "file", "load", "attachment")}
    digest = hashlib.sha256(ids["file"].bytes).digest()
    admin.execute(
        "INSERT INTO intake.mailbox (id, workspace_id, address) VALUES (%s, %s, %s)",
        (ids["mailbox"], ws, f"in-{ids['mailbox']}@example.com"),
    )
    admin.execute(
        "INSERT INTO intake.source (id, workspace_id, kind, name) VALUES (%s, %s, 'upload', 'Uploads')",
        (ids["source"], ws),
    )
    admin.execute(
        "INSERT INTO intake.mail_thread (id, workspace_id, mailbox_id, thread_key) VALUES (%s, %s, %s, 'k')",
        (ids["thread"], ws, ids["mailbox"]),
    )
    admin.execute(MESSAGE, (ids["message"], ws, ids["thread"], ids["mailbox"], f"<{ids['message']}>", age))
    admin.execute(
        "INSERT INTO intake.file (id, workspace_id, source_id, name, size_bytes, sha256, object_key) "
        "VALUES (%s, %s, %s, 'a.csv', 10, %s, 'k')",
        (ids["file"], ws, ids["source"], digest),
    )
    admin.execute(
        "INSERT INTO intake.load (id, workspace_id, file_id, source_id) VALUES (%s, %s, %s, %s)",
        (ids["load"], ws, ids["file"], ids["source"]),
    )
    admin.execute(
        "INSERT INTO intake.attachment (id, workspace_id, message_id, name, media_type, size_bytes, sha256) "
        "VALUES (%s, %s, %s, 'a.csv', 'text/csv', 10, %s)",
        (ids["attachment"], ws, ids["message"], digest),
    )
    return Chain(ws, **ids)


def column_names(admin: Admin, table: str) -> set[str]:
    schema, name = table.split(".")
    rows = admin.execute(
        "SELECT column_name FROM information_schema.columns WHERE table_schema = %s AND table_name = %s",
        (schema, name),
    ).fetchall()
    return {str(row[0]) for row in rows}


def version(admin: Admin) -> object:
    row = admin.execute("SELECT version_num FROM public.alembic_version").fetchone()
    return row[0] if row else None


def fill_new_columns(admin: Admin, base: Chain) -> None:
    admin.execute(
        "INSERT INTO intake.file (id, workspace_id, source_id, name, size_bytes, sha256, object_key, "
        "replaces_load_id, job_id, failure_trace) VALUES (%s, %s, %s, 'b.csv', 5, %s, 'k2', %s, 7, %s)",
        (uuid7(), base.workspace, base.source, hashlib.sha256(b"b").digest(), base.load, "a" * 32),
    )
    admin.execute(
        "INSERT INTO intake.file_rule_set (workspace_id, version) VALUES (%s, 4)", (base.workspace,)
    )
    admin.execute(
        "UPDATE intake.mail_message SET subject = 's', body_masked = 'masked', envelope_to = 'x@y.z' "
        "WHERE id = %s",
        (base.message,),
    )
    admin.execute(
        "UPDATE intake.attachment SET verdict = 'infected', threat_name = 'Eicar' WHERE id = %s",
        (base.attachment,),
    )


# Helpers for the batch 5.1 migration tests: a scratch database and one row of every intake table.
