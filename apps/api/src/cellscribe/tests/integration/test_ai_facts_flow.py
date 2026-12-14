from collections.abc import Awaitable, Callable, Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.ai.facts import service
from cellscribe.modules.ai.facts.store import StoredPacket
from cellscribe.modules.ai.types import Packet
from cellscribe.modules.normalisation.service import FactKey, fact_id
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.analysis_tools import add_load, in_tx, stamp
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.results_tools import (
    DAY,
    KEY,
    Stage,
    add_cause,
    add_issue,
    add_run,
    new_stage,
)

pytestmark = pytest.mark.integration
EVIDENCE = {"conditions": [{"kpi": "x2_sr", "op": "lt", "limit": 90, "actual": 61.25, "met": True}]}


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def seed_issue(database: Database) -> tuple[Stage, UUID]:
    with database.admin() as admin:
        stage = new_stage(database, admin)
        source = uuid7()
        admin.execute(
            "INSERT INTO intake.source (id, workspace_id, kind, name) VALUES (%s, %s, 'upload', 'Uploads')",
            (source, stage.workspace),
        )
        load = add_load(admin, stage.workspace, source, DAY)
        admin.execute("UPDATE intake.load SET slots = ARRAY[1, 2] WHERE id = %s", (load,))
        admin.execute(
            "INSERT INTO kpi.load_row (workspace_id, load_id, cell_id, day, file_row) "
            "VALUES (%s, %s, %s, %s, 14)",
            (stage.workspace, load, stage.cells[0], stamp(DAY)),
        )
        admin.execute(
            "INSERT INTO kpi.cell_day (workspace_id, cell_id, period_start, load_id, val, flags) "
            "VALUES (%s, %s, %s, %s, %s, 0)",
            (stage.workspace, stage.cells[0], stamp(DAY), load, [50.0, 61.25]),
        )
        run = add_run(stage)
        issue = add_issue(stage, run, stage.cells[0], impact=300, severity="critical")
        add_cause(stage, issue, evidence=EVIDENCE)
    return stage, issue


def storing(issue: UUID, packet: Packet) -> Callable[[AsyncSession], Awaitable[StoredPacket]]:
    async def store(session: AsyncSession) -> StoredPacket:
        return await service.store_packet(session, "issue", issue, packet)

    return store


def url(stage: Stage, fact: str, tail: str = "") -> str:
    return f"/v1/workspaces/{stage.workspace}/facts/{fact}{tail}"


def test_an_issue_packet_is_built_stored_once_and_read_back(database: Database) -> None:
    stage, issue = seed_issue(database)
    packet = in_tx(database, stage.workspace, lambda s: service.issue_packet(s, issue))
    by_key = {fact.key: fact for fact in packet.facts}
    assert str(by_key["value"].value) == "50.0"
    assert str(by_key["normal"].value) == "80.0"
    assert {"gap", "band_low", "failed", "cause_confidence", "evidence_x2_sr"} <= set(by_key)
    assert str(by_key["evidence_x2_sr"].value) == "61.2"
    assert len(by_key["value"].loads) == 1
    again = in_tx(database, stage.workspace, lambda s: service.issue_packet(s, issue))
    assert service.packet_hash(again) == service.packet_hash(packet)

    store = storing(issue, packet)

    first = in_tx(database, stage.workspace, store)
    second = in_tx(database, stage.workspace, store)
    assert (first.id, first.hash) == (second.id, second.hash)
    assert set(first.fact_ids) == set(by_key)
    loaded = in_tx(database, stage.workspace, lambda s: service.read_packet(s, first.id))
    assert loaded is not None
    assert loaded.hash == first.hash
    assert loaded.facts == packet.facts


def test_get_fact_and_its_rows_and_the_same_404_for_foreign_and_unknown(
    client: TestClient, database: Database
) -> None:
    stage, issue = seed_issue(database)
    packet = in_tx(database, stage.workspace, lambda s: service.issue_packet(s, issue))

    store = storing(issue, packet)

    stored = in_tx(database, stage.workspace, store)
    mine = client.get(url(stage, stored.fact_ids["value"]), headers=stage.headers)
    body = mine.json()
    assert mine.status_code == 200
    assert (body["kind"], body["value"], body["unit"]) == ("kpi_value", 50.0, "%")
    assert body["rows"]["total"] == 1
    assert body["rows"]["data"][0]["file_row"] == 14
    assert body["packet"]["sha256"] == stored.hash
    assert len(body["loads"]) == 1
    rows = client.get(url(stage, stored.fact_ids["value"], "/rows?limit=25"), headers=stage.headers)
    assert rows.status_code == 200
    assert rows.json()["next_cursor"] is None
    key = fact_id(FactKey("kpi_value", stage.cells[0], 1, DAY))
    assert client.get(url(stage, key), headers=stage.headers).json()["value"] == 50.0
    with database.admin() as admin:
        other = new_stage(database, admin)
    foreign = client.get(url(other, stored.fact_ids["value"]), headers=other.headers)
    unknown = client.get(url(other, "kpi_value.AAAAAAAAAAAA"), headers=other.headers)
    assert foreign.status_code == unknown.status_code == 404
    drop = {"trace_id", "instance"}
    assert {k: v for k, v in foreign.json().items() if k not in drop} == {
        k: v for k, v in unknown.json().items() if k not in drop
    }


# Integration tests of the facts part: packet build, store and read, getFact, rows, and the identical 404.
