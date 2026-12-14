import io
import zipfile
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.modules.intake.upload import problems
from cellscribe.tests.fake_clamd import built_test_virus
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.settings_tools import base, park_jobs, run_jobs, settings_app
from cellscribe.tests.integration.sources_tools import Space, audit_actions, new_space

pytestmark = pytest.mark.integration
HEADER = "Site,Cell,Latitude,Longitude,Band,Sector,Azimuth,Groups"
FIRST = (
    "S1,NR-1,51.5,-0.1,n78,1,90,region:North;Hot",
    "S1,NR-2,51.5,-0.1,L1800,2,210,region:North",
    "S2,NR-3,52.0,0.5,U2100,1,,",
    ",NR-4,52.0,0.5,n78,1,,",
    "S3,NR-5,95,0.5,n78,1,,",
    "S3,NR-6,52,0.5,X1,1,,",
)


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("topology")


@pytest.fixture(autouse=True)
def parked(database: Database) -> Iterator[None]:
    yield
    park_jobs(database)


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(settings_app(database, root), raise_server_exceptions=False) as found:
        yield found


def sheet(*rows: str, header: str = HEADER) -> bytes:
    return ("\n".join([header, *rows]) + "\n").encode()


def upload(client: TestClient, space: Space, data: bytes, key: str, who: str = "admin") -> httpx2.Response:
    headers = {**(space.admin if who == "admin" else space.engineer), "Idempotency-Key": key}
    files = {"file": ("sites-north.csv", data, "text/csv")}
    return client.post(f"{base(space)}/topology-imports", headers=headers, files=files)


def listing(client: TestClient, space: Space) -> dict[str, Any]:
    found: dict[str, Any] = client.get(f"{base(space)}/topology-imports", headers=space.engineer).json()
    return found


def counts(database: Database, space: Space) -> tuple[int, ...]:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT (SELECT count(*) FROM net.site WHERE workspace_id = %(w)s), "
            "(SELECT count(*) FROM net.cell WHERE workspace_id = %(w)s), "
            "(SELECT count(*) FROM net.cell_group WHERE workspace_id = %(w)s), "
            "(SELECT count(*) FROM net.group_member WHERE workspace_id = %(w)s)",
            {"w": space.workspace},
        ).fetchone()
    assert row is not None
    return tuple(int(str(v)) for v in row)


def assert_rejects(client: TestClient, space: Space, import_id: str) -> None:
    url = f"{base(space)}/topology-imports/{import_id}/rejects"
    page = client.get(f"{url}?limit=2", headers=space.engineer).json()
    assert [(r["row"], r["column"], r["reason"]["code"]) for r in page["data"]] == [
        (5, "Site", "missing_site"),
        (6, "Latitude", "bad_coordinates"),
    ]
    assert (page["total"], page["import_id"]) == (3, import_id)
    rest = client.get(f"{url}?limit=2&cursor={page['next_cursor']}", headers=space.engineer).json()
    assert [r["reason"]["code"] for r in rest["data"]] == ["unknown_band"]


def test_a_site_list_is_stored_queued_scanned_imported_and_its_rejects_listed(
    client: TestClient, database: Database, root: Path
) -> None:
    space = new_space(database)
    accepted = upload(client, space, sheet(*FIRST), "first")
    body = accepted.json()
    assert accepted.status_code == 202
    assert (body["import"]["state"], body["import"]["sites"], body["import"]["file_name"]) == (
        "checking",
        None,
        "sites-north.csv",
    )
    assert body["import"]["imported_by"]["id"] == str(space.admin_id)
    assert (root / str(space.workspace) / "topology" / body["import"]["id"]).is_file()
    assert run_jobs(database, root, space.workspace) == 1
    done = listing(client, space)
    shown = done["data"][0]
    assert (shown["state"], shown["sites"], shown["cells"], shown["groups"], shown["rows_rejected"]) == (
        "imported",
        2,
        3,
        2,
        3,
    )
    assert done["totals"] == {"sites": 2, "cells": 3, "groups": 2}
    assert counts(database, space) == (2, 3, 2, 3)
    with database.admin() as admin:
        rats = admin.execute(
            "SELECT name, rat, azimuth_deg FROM net.cell WHERE workspace_id = %s ORDER BY name",
            (space.workspace,),
        ).fetchall()
        assert audit_actions(admin, space.workspace).count("topology.imported") == 1
    assert rats == [("NR-1", "NR", 90), ("NR-2", "LTE", 210), ("NR-3", "UMTS", None)]
    assert_rejects(client, space, body["import"]["id"])


def test_a_second_import_updates_and_adds_and_deletes_nothing(
    client: TestClient, database: Database, root: Path
) -> None:
    space = new_space(database)
    upload(client, space, sheet(*FIRST[:3]), "one")
    run_jobs(database, root, space.workspace)
    assert counts(database, space) == (2, 3, 2, 3)
    again = sheet("S1,NR-1,51.6,-0.2,L2600,,,custom:Extra", "S9,NR-9,53,1,n41,3,10,region:North")
    upload(client, space, again, "two")
    run_jobs(database, root, space.workspace)
    assert counts(database, space) == (3, 4, 3, 5)
    shown = listing(client, space)["data"][0]
    assert (shown["sites"], shown["sites_added"], shown["cells"], shown["cells_updated"]) == (2, 1, 2, 1)
    with database.admin() as admin:
        row = admin.execute(
            "SELECT rat, band, sector, azimuth_deg FROM net.cell WHERE workspace_id = %s AND name = 'NR-1'",
            (space.workspace,),
        ).fetchone()
        site = admin.execute(
            "SELECT lat FROM net.site WHERE workspace_id = %s AND code = 'S1'", (space.workspace,)
        ).fetchone()
    assert row == ("LTE", "L2600", 1, 90)
    assert site == (51.6,)


def test_a_retry_with_the_same_key_is_one_import_and_a_changed_body_is_422(
    client: TestClient, database: Database, root: Path
) -> None:
    space = new_space(database)
    first = upload(client, space, sheet(*FIRST[:2]), "k")
    replay = upload(client, space, sheet(*FIRST[:2]), "k")
    assert replay.json() == first.json()
    changed = upload(client, space, sheet(*FIRST[:3]), "k")
    assert (changed.status_code, changed.json()["type"]) == (422, "/problems/idempotency-key-reused")
    assert len(list((root / str(space.workspace) / "topology").iterdir())) == 1
    assert len(listing(client, space)["data"]) == 1


def test_a_large_or_wrong_type_file_is_413_or_415_and_keeps_nothing(
    client: TestClient, database: Database, root: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    space = new_space(database)
    wrong = upload(client, space, b"%PDF-1.7\n" + b"x" * 200, "pdf")
    assert (wrong.status_code, wrong.json()["type"]) == (415, "/problems/unsupported-file-type")
    monkeypatch.setattr(problems, "MAX_FILE_BYTES", 2_000)
    big = upload(client, space, sheet(*(FIRST * 100)), "big")
    assert (big.status_code, big.json()["type"]) == (413, "/problems/file-too-large")
    assert listing(client, space)["data"] == []
    assert not (root / str(space.workspace) / "topology").exists()


def test_only_a_site_manager_uploads_and_other_workspaces_see_nothing(
    client: TestClient, database: Database, root: Path
) -> None:
    space, other = new_space(database), new_space(database)
    assert upload(client, space, sheet(*FIRST[:2]), "e", "engineer").status_code == 403
    mine = upload(client, space, sheet(*FIRST[:2]), "a").json()["import"]["id"]
    run_jobs(database, root, space.workspace)
    assert client.get(f"{base(space)}/topology-imports", headers=other.admin).status_code == 404
    rejects = f"{base(other)}/topology-imports/{mine}/rejects"
    assert client.get(rejects, headers=other.admin).status_code == 404
    assert listing(client, other)["data"] == []
    assert counts(database, other) == (0, 0, 0, 0)


def test_an_infected_file_is_deleted_and_never_parsed_and_a_down_scanner_defers(
    client: TestClient, database: Database, root: Path
) -> None:
    space = new_space(database)
    infected = sheet(*FIRST[:2]) + built_test_virus() + b"\n"
    kept = upload(client, space, sheet(*FIRST[:2]), "clean").json()["import"]["id"]
    run_jobs(database, root, space.workspace, "close")
    assert listing(client, space)["data"][0]["state"] == "checking"
    assert counts(database, space) == (0, 0, 0, 0)
    bad = upload(client, space, infected, "virus").json()["import"]["id"]
    with database.admin() as admin:
        admin.execute("UPDATE core.job SET run_after = now() WHERE workspace_id = %s", (space.workspace,))
    run_jobs(database, root, space.workspace)
    states = {item["id"]: item for item in listing(client, space)["data"]}
    assert (states[bad]["state"], states[kept]["state"]) == ("failed", "imported")
    assert states[bad]["reason"] == "The file didn't pass the security scan and was deleted."
    assert not (root / str(space.workspace) / "topology" / bad).exists()


def test_a_file_without_the_columns_or_a_broken_xlsx_file_fails_with_its_reason(
    client: TestClient, database: Database, root: Path
) -> None:
    space = new_space(database)
    upload(client, space, sheet("S1,C1", header="Site,Cell"), "cols")
    sheet_file = io.BytesIO()
    with zipfile.ZipFile(sheet_file, "w") as book:
        book.writestr("[Content_Types].xml", "<Types/>")
        book.writestr("xl/workbook.xml", "<workbook/>")
    upload(client, space, sheet_file.getvalue(), "xlsx")
    run_jobs(database, root, space.workspace)
    reasons = {item["reason"] for item in listing(client, space)["data"]}
    assert reasons == {
        "The file needs the columns Site, Cell, Latitude, Longitude and Band.",
        "The file couldn't be opened.",
    }
    assert counts(database, space) == (0, 0, 0, 0)


# Database tests for the site list: upload, scan, import, rejects, idempotency, limits and workspaces.
