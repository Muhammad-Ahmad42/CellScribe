from pathlib import Path
from uuid import UUID

from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response

from cellscribe.core.ids import uuid7
from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.modules.intake.upload.limits import UploadLimits
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import access_app, person
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.intake_tools import add_upload
from cellscribe.tests.tokens import claims, mint, rsa_key

KEY = rsa_key()
CSV = b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n"
LOAD = (
    "INSERT INTO intake.load (id, workspace_id, file_id, source_id, state, first_day, last_day, "
    "health_score, finished_at) SELECT %s, f.workspace_id, f.id, f.source_id, 'loaded', '2026-11-17', "
    "'2026-11-18', 92, '2026-11-18T03:12:00Z' FROM intake.file f WHERE f.id = %s"
)
COUNTS = (
    "SELECT (SELECT count(*) FROM intake.file WHERE workspace_id = %(w)s), "
    "(SELECT count(*) FROM core.job WHERE workspace_id = %(w)s AND kind = 'ingest'), "
    "(SELECT count(*) FROM audit.event WHERE workspace_id = %(w)s AND action = 'file.uploaded'), "
    "(SELECT count(*) FROM core.event_outbox WHERE workspace_id = %(w)s AND resource_type = 'file')"
)


def storage_app(database: Database, root: Path) -> FastAPI:
    app = access_app(database, KEY)
    app.state.storage = StorageRuntime(LocalStorage(root), LinkSigner(b"k" * 32))
    app.state.upload_limits = UploadLimits(member_limit=1000, workspace_limit=1000)
    return app


def uploader(database: Database, workspace: UUID, role: str = "engineer") -> dict[str, str]:
    with database.admin() as admin:
        user, subject, email = person(admin)
        seed.member(admin, workspace, user, role)
    return {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email))}"}


def load_in(database: Database, root: Path, workspace: UUID) -> UUID:
    load = uuid7()
    with database.admin() as admin:
        upload = add_upload(admin, root, workspace, f"cell,kpi\n{uuid7()}\n".encode())
        admin.execute(LOAD, (load, upload.file_id))
    return load


def counts(admin: Admin, workspace: UUID) -> tuple[int, ...]:
    row = admin.execute(COUNTS, {"w": workspace}).fetchone()
    assert row is not None
    return tuple(int(str(value)) for value in row)


def post(
    client: TestClient,
    workspace: UUID,
    headers: dict[str, str],
    data: bytes,
    options: dict[str, str] | None = None,
) -> Response:
    sent = {**headers, "Idempotency-Key": (options or {}).get("key", str(uuid7()))}
    form = {"replaces_load_id": options["replaces"]} if options and "replaces" in options else {}
    name = (options or {}).get("name", "KPI_18Nov.csv")
    files = {"file": (name, data, "application/octet-stream")}
    return client.post(f"/v1/workspaces/{workspace}/files", headers=sent, files=files, data=form)


def stored_objects(root: Path, workspace: UUID) -> list[Path]:
    return sorted(path for path in (root / str(workspace)).rglob("*") if path.is_file())


# Helpers for the upload route's database tests: an app with storage, a member, a load, posts and row counts.
