import io
from collections.abc import Iterator
from pathlib import Path
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook

from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.modules.delivery import repository
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.analysis_tools import in_tx
from cellscribe.tests.integration.delivery_tools import DAY, Setup, analyse, prepare, services, with_storage
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import KEY, headers_for

pytestmark = pytest.mark.integration
Rig = tuple[Setup, TestClient, Path]
XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
REPORT_KEYS = {"id", "title", "kind", "period", "scope", "status", "counts", "failure", "recipient_list"}


@pytest.fixture(scope="module")
def rig(
    database: Database, tmp_path_factory: pytest.TempPathFactory
) -> Iterator[tuple[Setup, TestClient, Path]]:
    root = tmp_path_factory.mktemp("delivery")
    setup = prepare(database)
    analyse(database, setup, services(root, FakeSender()))
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as client:
        with_storage(client, root)
        yield setup, client, root


def first_report(rig: Rig) -> dict[str, object]:
    setup, client, _ = rig
    found = client.get(f"{setup.base}/reports", headers=setup.admin)
    assert found.status_code == 200, found.text
    return dict(found.json()["data"][0])


def test_report_routes_list_and_read_the_built_report(rig: Rig) -> None:
    setup, client, _ = rig
    listed = client.get(f"{setup.base}/reports?state=ready&kind=daily", headers=setup.admin).json()
    assert len(listed["data"]) == 1
    assert set(listed["data"][0]) >= REPORT_KEYS
    assert listed["next_cursor"] is None
    read = client.get(f"{setup.base}/reports/{listed['data'][0]['id']}", headers=setup.admin)
    assert read.status_code == 200
    body = read.json()
    assert body["status"] == "sent"
    assert body["counts"]["issues"] > 0
    assert body["recipient_list"] == {"name": "Team"}
    assert body["sheets"][0]["id"] == f"issues-{DAY.isoformat()}"
    assert body["branding"]["logo_url"] is None


def test_report_routes_page_a_sheet(rig: Rig) -> None:
    setup, client, _ = rig
    report = first_report(rig)
    path = f"{setup.base}/reports/{report['id']}/sheets/issues-{DAY.isoformat()}"
    page = client.get(f"{path}?limit=2", headers=setup.admin).json()
    assert page["kind"] == "table"
    assert len(page["data"]) == 2
    assert page["next_cursor"] is not None
    rest = client.get(f"{path}?limit=200&cursor={page['next_cursor']}", headers=setup.admin).json()
    assert len(rest["data"]) == page["total"] - 2
    missing = client.get(f"{setup.base}/reports/{report['id']}/sheets/nothing", headers=setup.admin)
    assert missing.status_code == 404


def test_report_routes_download_the_pdf_and_refuse_excel(rig: Rig) -> None:
    setup, client, root = rig
    report = first_report(rig)
    base = f"{setup.base}/reports/{report['id']}/file"
    light = client.get(f"{base}?format=pdf", headers=setup.admin)
    assert light.status_code == 200
    assert light.headers["content-type"] == "application/pdf"
    assert light.content.startswith(b"%PDF")
    dark = client.get(f"{base}?format=pdf&theme=dark", headers=setup.admin)
    assert dark.status_code == 200
    assert len(list(root.rglob("report-dark.pdf"))) == 1
    sheet = client.get(f"{base}?format=xlsx", headers=setup.admin)
    assert sheet.status_code == 200
    assert sheet.headers["content-type"] == XLSX_TYPE
    assert 'filename="' in sheet.headers["content-disposition"]
    book = load_workbook(io.BytesIO(sheet.content))
    assert book.sheetnames[0] == "Cover"
    assert len(book.sheetnames) >= 2
    assert len(list(root.rglob("report.xlsx"))) == 1


def test_report_routes_create_one_once_and_check_the_request(rig: Rig) -> None:
    setup, client, _ = rig
    day = DAY.isoformat()
    request: dict[str, Any] = {
        "period": {"from": day, "to": day},
        "cells": {"kind": "all"},
        "kpi_slots": None,
        "recipient_list_id": None,
        "formats": [],
        "pdf_theme": "light",
        "schedule": None,
    }
    headers = {**setup.admin, "Idempotency-Key": str(uuid4())}
    made = client.post(f"{setup.base}/reports", json=request, headers=headers)
    assert made.status_code == 202, made.text
    assert made.json()["report"]["status"] == "generating"
    assert made.json()["report"]["period"] == {"from": day, "to": day}
    assert made.json()["job"]["id"].isdigit()
    again = client.post(f"{setup.base}/reports", json=request, headers=headers)
    assert again.json()["report"]["id"] == made.json()["report"]["id"]
    late = {**request, "period": {"from": "2000-01-01", "to": "2000-01-01"}}
    refused = client.post(
        f"{setup.base}/reports", json=late, headers={**setup.admin, "Idempotency-Key": "k2"}
    )
    assert refused.status_code == 422
    assert refused.json()["errors"][0]["code"] == "no_analysed_day"
    excel = {**request, "formats": ["xlsx"]}
    accepted = client.post(f"{setup.base}/reports", json=excel, headers={**headers, "Idempotency-Key": "k3"})
    assert accepted.status_code == 202


def test_report_routes_keep_other_workspaces_and_roles_out(database: Database, rig: Rig) -> None:
    setup, client, _ = rig
    report = first_report(rig)
    other = prepare(database, with_list=False)
    outside = client.get(f"{setup.base}/reports/{report['id']}", headers=other.admin)
    assert outside.status_code == 404
    assert client.get(f"{other.base}/reports", headers=other.admin).json()["data"] == []
    seen = in_tx(database, other.scene.workspace, lambda s: repository.get_report(s, report["id"]))  # type: ignore[arg-type]
    assert seen is None
    viewer, _ = headers_for(database, setup.scene.workspace, "viewer")
    denied = client.post(f"{setup.base}/reports", json={}, headers={**viewer, "Idempotency-Key": "k4"})
    assert denied.status_code == 403


# The report routes: list, read, sheet pages, PDF download, creation and keeping others out.
