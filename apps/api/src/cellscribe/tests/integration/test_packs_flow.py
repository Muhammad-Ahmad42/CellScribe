from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.delivery_tools import with_storage
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.packs_tools import NO_HASH, Rig, build_pack, make_rig, read, submit, v1_tier
from cellscribe.tests.integration.sources_tools import KEY

pytestmark = pytest.mark.integration
tier = pytest.fixture(scope="module")(v1_tier)
GOOD_TEXT = "Both regulator KPIs are reported as measured for the period."


@pytest.fixture(scope="module")
def world(
    database: Database, tmp_path_factory: pytest.TempPathFactory, tier: None
) -> Iterator[tuple[Rig, TestClient]]:
    rig = make_rig(database, tmp_path_factory.mktemp("packs"))
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as client:
        with_storage(client, rig.root)
        yield rig, client


def test_pack_is_built_with_kpis_and_a_cover_note_that_passes_the_check(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    pack = build_pack(database, rig, FakeSender())
    shown = read(client, rig, pack)
    assert shown["state"] == "draft"
    assert [each["status"] for each in shown["kpis"]] == ["below", "below"]
    check = shown["cover_note"]["number_check"]
    assert check["mismatches"] == []
    assert check["total"] >= 4
    assert shown["cover_note"]["allowed_actions"] == ["edit"]
    assert shown["allowed_actions"] == ["submit"]
    assert shown["content_hash"].startswith("sha256:")
    listed = client.get(f"{rig.base}/compliance-packs", headers=rig.manager).json()
    assert listed["data"][0]["id"] == str(pack)
    assert listed["default_pack_id"] == str(pack)


def test_cells_page_worst_first_and_an_unknown_kpi_is_refused(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    pack = build_pack(database, rig, FakeSender())
    path = f"{rig.base}/compliance-packs/{pack}/cells"
    first = client.get(f"{path}?limit=2", headers=rig.manager).json()
    assert (first["kpi_slot"], first["total"], len(first["data"])) == (1, 3, 2)
    assert first["data"][0]["drag"] >= first["data"][1]["drag"]
    rest = client.get(f"{path}?limit=2&cursor={first['next_cursor']}", headers=rig.manager).json()
    assert len(rest["data"]) == 1
    assert rest["next_cursor"] is None
    unknown = client.get(f"{path}?kpi=9", headers=rig.manager)
    assert unknown.status_code == 422
    assert unknown.json()["errors"][0]["code"] == "unknown_kpi"


def test_pack_files_render_through_the_existing_renderers(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    pack = build_pack(database, rig, FakeSender())
    base = f"{rig.base}/reports/{pack}/file"
    assert client.get(f"{base}?format=pdf", headers=rig.manager).content.startswith(b"%PDF")
    assert client.get(f"{base}?format=xlsx", headers=rig.manager).status_code == 200


def test_cover_note_edit_needs_a_version_and_holds_a_figure_that_matches_no_fact(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    pack = build_pack(database, rig, FakeSender())
    path = f"{rig.base}/compliance-packs/{pack}/cover-note"
    assert client.patch(path, json={"text": GOOD_TEXT}, headers=rig.mutating()).status_code == 428
    stale = {**rig.mutating(), "If-Match": '"9"'}
    assert client.patch(path, json={"text": GOOD_TEXT}, headers=stale).status_code == 412
    wrong = {"text": "Availability was 12.3% last week."}
    held = client.patch(path, json=wrong, headers={**rig.mutating(), "If-Match": '"1"'})
    assert held.status_code == 200
    assert held.json()["number_check"]["mismatches"][0]["figure"] == "12.3%"
    refused = submit(client, rig, pack, read(client, rig, pack)["content_hash"])
    assert refused.status_code == 403


def test_cover_note_edit_changes_the_hash_and_the_author(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    pack = build_pack(database, rig, FakeSender())
    before = read(client, rig, pack)
    path = f"{rig.base}/compliance-packs/{pack}/cover-note"
    good = client.patch(path, json={"text": GOOD_TEXT}, headers={**rig.mutating(), "If-Match": '"1"'})
    assert good.status_code == 200
    assert good.headers["etag"] == '"2"'
    after = read(client, rig, pack)
    assert after["content_hash"] != before["content_hash"]
    assert after["cover_note"]["written_by"]["kind"] == "person"
    assert after["allowed_actions"] == ["submit"]


def test_another_workspace_cannot_read_edit_or_send_a_pack(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    pack = build_pack(database, rig, FakeSender())
    other = make_rig(database, rig.root)
    assert client.get(f"{other.base}/compliance-packs/{pack}", headers=other.manager).status_code == 404
    assert client.get(f"{other.base}/compliance-packs", headers=other.manager).json()["data"] == []
    cells = client.get(f"{other.base}/compliance-packs/{pack}/cells", headers=other.manager)
    assert cells.status_code == 404
    assert submit(client, other, pack, NO_HASH).status_code == 404
    path = f"{other.base}/compliance-packs/{pack}/cover-note"
    patch = client.patch(path, json={"text": GOOD_TEXT}, headers={**other.mutating(), "If-Match": '"1"'})
    assert patch.status_code == 404
    assert client.get(f"{other.base}/approvals/{pack}/outgoing", headers=other.manager).status_code == 404


# Compliance packs: built from KPI facts, read, paged, rendered, edited under If-Match, kept in a workspace.
