import hashlib
import json
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.registry import JobKind, JobRegistry
from cellscribe.integrations.scanner.clamd import ClamdScanner
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.modules.intake.jobs import INGEST, SCANNER_SERVICE, STEPS, STORAGE_SERVICE, ingest
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import work_once

SOURCE = (
    "INSERT INTO intake.source (id, workspace_id, kind, name) VALUES (%s, %s, 'upload', 'Uploads') "
    "ON CONFLICT (workspace_id) WHERE kind = 'upload' DO NOTHING"
)
FILE = (
    "INSERT INTO intake.file (id, workspace_id, source_id, name, size_bytes, sha256, object_key, "
    "received_at) SELECT %s, %s, s.id, %s, %s, %s, %s, now() - %s::interval FROM intake.source s "
    "WHERE s.workspace_id = %s AND s.kind = 'upload'"
)
ENQUEUE = "SELECT core.enqueue_job(:k, CAST(:p AS jsonb), :d, NULL)"
ROW = (
    "SELECT state, failure_code, failure_trace IS NOT NULL, object_key IS NOT NULL, job_id, media_type "
    "FROM intake.file WHERE id = %s"
)


@dataclass(frozen=True)
class Upload:
    workspace: UUID
    file_id: UUID
    key: StorageKey


@dataclass(frozen=True)
class Placed:
    age: str = "0 seconds"
    key_owner: UUID | None = None


def add_upload(admin: Admin, root: Path, workspace: UUID, data: bytes, placed: Placed = Placed()) -> Upload:
    file_id, age = uuid7(), placed.age
    key = workspace_key(placed.key_owner or workspace, "files", str(file_id))
    path = LocalStorage(root).path_for(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    admin.execute(SOURCE, (uuid7(), workspace))
    digest = hashlib.sha256(data).digest()
    values = (file_id, workspace, f"KPI_{file_id}.csv", len(data), digest, key.value, age, workspace)
    admin.execute(FILE, values)
    return Upload(workspace, file_id, key)


def enqueue_ingest(database: Database, upload: Upload, kind: str = INGEST) -> int:
    params = {"k": kind, "p": json.dumps({"file_id": str(upload.file_id)}), "d": f"{kind}:{upload.file_id}"}
    found = scalar(database, ENQUEUE, params, As(workspace=upload.workspace))
    assert isinstance(found, int)
    return found


def services(root: Path, port: int) -> Mapping[str, object]:
    return {STORAGE_SERVICE: LocalStorage(root), SCANNER_SERVICE: ClamdScanner("127.0.0.1", port, 5)}


def ingest_registry(kind: str) -> JobRegistry:
    registry = JobRegistry()
    registry.register(JobKind(kind, "workspace", ingest, "Receive a file", steps=STEPS))
    return registry


async def ingest_once(database: Database, root: Path, port: int, kind: str) -> bool:
    return await work_once(database, ingest_registry(kind), "workspace", services(root, port))


def file_row(admin: Admin, file_id: UUID) -> tuple[object, ...]:
    found = admin.execute(ROW, (file_id,)).fetchone()
    assert found is not None
    return tuple(found)


def jobs_of(admin: Admin, workspace: UUID, kind: str) -> list[tuple[object, ...]]:
    rows = admin.execute(
        "SELECT id, payload, step, attempts, done_at IS NOT NULL, run_after > now() + interval '30 seconds' "
        "FROM core.job WHERE workspace_id = %s AND kind = %s ORDER BY id",
        (workspace, kind),
    ).fetchall()
    return [tuple(row) for row in rows]


def file_events(admin: Admin, workspace: UUID, file_id: UUID) -> int:
    row = admin.execute(
        "SELECT count(*) FROM core.event_outbox WHERE workspace_id = %s AND resource_type = 'file' "
        "AND resource_id = %s",
        (workspace, str(file_id)),
    ).fetchone()
    return int(str(row[0])) if row else 0


# Intake test helpers: an uploaded file and its object, its ingest job under a test kind, one pass, the rows.
