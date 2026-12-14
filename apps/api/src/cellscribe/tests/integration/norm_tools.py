import asyncio
import hashlib
import json
from dataclasses import dataclass
from datetime import date, timedelta
from pathlib import Path
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.integrations.storage.keys import workspace_key
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.modules.normalisation.jobs import KINDS
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import new_workspace, work_once

HEADER = (
    "Date,Cell Name,Cell Availability (%),RRC Setup Success Rate (%),RRC Setup Successes,"
    "RRC Setup Attempts,DL User Throughput (Mbps)"
)
ENQUEUE = "SELECT core.enqueue_job('load', CAST(:p AS jsonb), :d, NULL)"
SOURCE = "INSERT INTO intake.source (id, workspace_id, kind, name, mailbox_id) VALUES (%s, %s, %s, %s, %s)"


@dataclass(frozen=True)
class Feed:
    workspace: UUID
    source: UUID
    root: Path


def text_day(day: date) -> str:
    return day.strftime("%d/%m/%Y")


def days_ago(count: int) -> date:
    return date.today() - timedelta(days=count)


def csv_of(*rows: str, header: str = HEADER) -> bytes:
    return ("\n".join([header, *rows]) + "\n").encode()


def new_feed(database: Database, root: Path, workspace: UUID | None = None, kind: str = "upload") -> Feed:
    ws = workspace or new_workspace(database)
    source, mailbox = uuid7(), None
    with database.admin() as admin:
        if kind == "mailbox":
            mailbox = uuid7()
            admin.execute(
                "INSERT INTO intake.mailbox (id, workspace_id, address) VALUES (%s, %s, %s)",
                (mailbox, ws, f"in-{mailbox}@example.com"),
            )
        admin.execute(SOURCE, (source, ws, kind, f"Source {source}", mailbox))
    return Feed(ws, source, root)


def add_file(admin: Admin, feed: Feed, data: bytes, age: str = "0 seconds") -> UUID:
    file_id = uuid7()
    key = workspace_key(feed.workspace, "files", str(file_id))
    path = LocalStorage(feed.root).path_for(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    digest = hashlib.sha256(data + file_id.bytes).digest()
    admin.execute(
        "INSERT INTO intake.file (id, workspace_id, source_id, name, media_type, size_bytes, sha256, "
        "object_key, state, received_at) VALUES (%s, %s, %s, %s, 'text/csv', %s, %s, %s, 'checking', "
        "now() - %s::interval)",
        (file_id, feed.workspace, feed.source, f"KPI_{file_id}.csv", len(data), digest, key.value, age),
    )
    return file_id


def queue_load(database: Database, feed: Feed, file_id: UUID, load_id: UUID | None = None) -> int:
    body = {"file_id": str(file_id)}
    if load_id is not None:
        body["load_id"] = str(load_id)
    key = f"load:{load_id or file_id}"
    found = scalar(database, ENQUEUE, {"p": json.dumps(body), "d": key}, As(workspace=feed.workspace))
    assert isinstance(found, int)
    return found


def registry() -> JobRegistry:
    found = JobRegistry()
    for kind in KINDS:
        found.register(kind)
    return found


async def drain(database: Database, root: Path, limit: int = 20) -> int:
    ran = 0
    while ran < limit and await work_once(database, registry(), "workspace", {"storage": LocalStorage(root)}):
        ran += 1
    return ran


def run_jobs(database: Database, root: Path, limit: int = 20) -> int:
    return asyncio.run(drain(database, root, limit))


def load_file(database: Database, feed: Feed, data: bytes, age: str = "0 seconds") -> UUID:
    with database.admin() as admin:
        file_id = add_file(admin, feed, data, age)
    queue_load(database, feed, file_id)
    run_jobs(database, feed.root)
    return file_id


def file_outcome(admin: Admin, file_id: UUID) -> tuple[str, str | None]:
    row = admin.execute("SELECT state, failure_code FROM intake.file WHERE id = %s", (file_id,)).fetchone()
    assert row is not None
    return str(row[0]), None if row[1] is None else str(row[1])


def load_of(admin: Admin, file_id: UUID) -> tuple[object, ...]:
    row = admin.execute(
        "SELECT id, state, failure_code, rows_read, rows_loaded, rows_rejected, health_score, slots, "
        "first_day, last_day FROM intake.load WHERE file_id = %s ORDER BY started_at DESC, id DESC LIMIT 1",
        (file_id,),
    ).fetchone()
    assert row is not None
    return tuple(row)


COUNTS = {
    "cell_day": "SELECT count(*) FROM kpi.cell_day WHERE workspace_id = %s",
    "load_row": "SELECT count(*) FROM kpi.load_row WHERE workspace_id = %s",
    "reject": "SELECT count(*) FROM intake.reject WHERE workspace_id = %s",
    "cell": "SELECT count(*) FROM net.cell WHERE workspace_id = %s",
    "source_health": "SELECT count(*) FROM intake.source_health WHERE workspace_id = %s",
}


def count_rows(admin: Admin, table: str, workspace: UUID) -> int:
    row = admin.execute(COUNTS[table], (workspace,)).fetchone()
    return int(str(row[0])) if row else 0


def job_keys(admin: Admin, workspace: UUID) -> set[str]:
    rows = admin.execute("SELECT dedupe_key FROM core.job WHERE workspace_id = %s", (workspace,)).fetchall()
    return {str(row[0]).split(":", 1)[1] for row in rows if row[0]}


# Helpers for the load tests: a source and its files in local storage, a queued load, one pass of the worker.
