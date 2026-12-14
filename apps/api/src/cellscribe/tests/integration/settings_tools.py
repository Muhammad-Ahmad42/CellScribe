import asyncio
import json
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import UUID

from fastapi import FastAPI
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.integrations.scanner.clamd import ClamdScanner
from cellscribe.integrations.storage.keys import workspace_key
from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.job_kinds import job_registry
from cellscribe.modules.intake.upload.limits import UploadLimits
from cellscribe.tests.fake_clamd import Mode, running_clamd
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import work_once
from cellscribe.tests.integration.sources_tools import KEY, Space

KPIS = (
    (1, "call_drop_rate", "Call drop rate", "%", "lower", "ratio", None, 2.0, 3.0),
    (2, "cell_availability", "Cell availability", "%", "higher", "availability", None, 98.0, 95.0),
    (3, "dl_throughput", "DL throughput", "Mbps", "higher", "mean", None, None, None),
)
HEADER = "Date,Cell Name,Call Drops,Call Attempts,Cell Availability (%),Extra"
MAP_COLUMNS = (
    ("Date", "date", None),
    ("Cell Name", "cell", None),
    ("Call Drops", "kpi_numerator", 1),
    ("Call Attempts", "kpi_denominator", 1),
    ("Cell Availability (%)", "kpi_value", 2),
    ("Extra", "ignored", None),
)
WRITES = (
    "SELECT (SELECT count(*) FROM kpi.cell_day WHERE workspace_id = %(w)s), "
    "(SELECT count(*) FROM kpi.load_row WHERE workspace_id = %(w)s), "
    "(SELECT count(*) FROM net.cell WHERE workspace_id = %(w)s), "
    "(SELECT count(*) FROM net.site WHERE workspace_id = %(w)s), "
    "(SELECT count(*) FROM kpi.definition WHERE workspace_id = %(w)s), "
    "(SELECT count(*) FROM intake.load WHERE workspace_id = %(w)s)"
)


def settings_app(database: Database, root: Path) -> FastAPI:
    app = access_app(database, KEY)
    app.state.storage = StorageRuntime(LocalStorage(root), LinkSigner(b"k" * 32))
    app.state.upload_limits = UploadLimits(member_limit=1000, workspace_limit=1000)
    return app


def day(offset: int = 2) -> str:
    return (datetime.now(UTC) - timedelta(days=offset)).date().isoformat()


def csv_body(*rows: str) -> bytes:
    return ("\n".join([HEADER, *rows]) + "\n").encode()


def good_rows() -> tuple[str, ...]:
    return (f"{day()},NR-1,3,100,99.1,x", f"{day()},NR-2,1,50,98.5,y")


def seed_catalogue(admin: Admin, workspace: UUID) -> None:
    for slot, code, name, unit, better, agg, weight, target, alarm in KPIS:
        admin.execute(
            "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg, weight_slot, "
            "target, alarm_at) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            (workspace, slot, code, name, unit, better, agg, weight, target, alarm),
        )


def add_map(admin: Admin, space: Space, source: UUID, pack: str | None = "huawei_nr_daily") -> None:
    columns = [{"header": h, "kind": k, "slot": s} for h, k, s in MAP_COLUMNS]
    admin.execute(
        "INSERT INTO kpi.column_map (id, workspace_id, source_id, version, vendor_pack, columns) "
        "VALUES (%s, %s, %s, 1, %s, %s)",
        (uuid7(), space.workspace, source, pack, json.dumps(columns)),
    )


def put_file(admin: Admin, root: Path, space: Space, source: UUID, data: bytes) -> UUID:
    found = uuid7()
    key = workspace_key(space.workspace, "files", str(found))
    path = LocalStorage(root).path_for(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    admin.execute(
        "INSERT INTO intake.file (id, workspace_id, source_id, name, size_bytes, sha256, object_key, state) "
        "VALUES (%s, %s, %s, 'KPI_NR.csv', %s, decode(%s, 'hex'), %s, 'loaded')",
        (found, space.workspace, source, len(data), uuid7().hex + uuid7().hex, key.value),
    )
    return found


def writes(admin: Admin, workspace: UUID) -> tuple[int, ...]:
    row = admin.execute(WRITES, {"w": workspace}).fetchone()
    assert row is not None
    return tuple(int(str(value)) for value in row)


async def _drain(database: Database, root: Path, mode: Mode) -> int:
    ran = 0
    async with running_clamd(mode) as fake:
        services = {"storage": LocalStorage(root), "scanner": ClamdScanner("127.0.0.1", fake.port, 5)}
        while ran < 20 and await work_once(database, job_registry(), "workspace", services):
            ran += 1
    return ran


def run_jobs(database: Database, root: Path, workspace: UUID, mode: Mode = "scan") -> int:
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET run_after = now() + interval '1 hour' WHERE workspace_id <> %s "
            "AND done_at IS NULL AND failed_at IS NULL",
            (workspace,),
        )
    return asyncio.run(_drain(database, root, mode))


def park_jobs(database: Database) -> None:
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET run_after = now() + interval '30 days' WHERE done_at IS NULL "
            "AND failed_at IS NULL AND kind IN ('map_recompute', 'source_test', 'topology_import')"
        )


def base(space: Space) -> str:
    return f"/v1/workspaces/{space.workspace}"


def source_version(client: TestClient, space: Space, source: UUID) -> int:
    found = client.get(f"{base(space)}/sources", headers=space.admin).json()["data"]
    return int(next(item["version"] for item in found if item["id"] == str(source)))


# Helpers for the settings database tests: a catalogue, a map, a stored file, job runs and write counts.
