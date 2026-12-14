import asyncio
from collections.abc import Awaitable, Callable
from uuid import UUID

import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.normalisation.map_repository import (
    MapSourceMissingError,
    current_map,
    first_map,
    kpi_infos,
    save_map,
)
from cellscribe.modules.normalisation.staging import ColumnAssignment
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.migration_tools import new_workspace

pytestmark = pytest.mark.integration
FILE_A = [
    "Date",
    "Cell Name",
    "PSCell Change Success Rate (%)",
    "Call Drops",
    "Call Attempts",
    "Call Drop Rate (%)",
    "Site",
]
FILE_B = ["Cell Name", "Date", "Call Drop Rate (%)", "Cell Availability (%)", "Call Drops", "Call Attempts"]


def in_workspace[T](database: Database, workspace: UUID, work: Callable[[AsyncSession], Awaitable[T]]) -> T:
    async def go() -> T:
        async with (
            sessions(database) as pool,
            open_transaction(pool, workspace_id=workspace, user_id=None) as session,
        ):
            return await work(session)

    return asyncio.run(go())


def add_source(database: Database, workspace: UUID, kind: str = "upload") -> UUID:
    source = uuid7()
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO intake.source (id, workspace_id, kind, name) VALUES (%s, %s, %s, 'U')",
            (source, workspace, kind),
        )
    return source


def slots(database: Database, workspace: UUID) -> dict[str, int]:
    async def work(session: AsyncSession) -> dict[str, int]:
        rows = await session.execute(text("SELECT code, slot FROM kpi.definition"))
        return {str(code): int(slot) for code, slot in rows}

    return in_workspace(database, workspace, work)


def test_the_first_file_creates_version_one_and_the_kpis(database: Database) -> None:
    with database.admin() as admin:
        workspace = new_workspace(admin)
    source = add_source(database, workspace)
    made = in_workspace(database, workspace, lambda s: first_map(s, source, FILE_A))
    assert made is not None
    assert (made.version, made.vendor_pack) == (1, "huawei_nr_daily")
    assert [(c.header, c.kind) for c in made.columns][:2] == [("Date", "date"), ("Cell Name", "cell")]
    assert "Site" not in [c.header for c in made.columns]
    found = slots(database, workspace)
    assert found == {"call_drop_rate": 1, "pscell_change_sr": 2}
    by_header = {c.header: c.slot for c in made.columns}
    assert by_header["Call Drops"] == by_header["Call Drop Rate (%)"] == 1
    assert in_workspace(database, workspace, lambda s: current_map(s, source)) == made


def test_a_second_call_returns_the_existing_map(database: Database) -> None:
    with database.admin() as admin:
        workspace = new_workspace(admin)
    source = add_source(database, workspace)
    first = in_workspace(database, workspace, lambda s: first_map(s, source, FILE_A))
    again = in_workspace(database, workspace, lambda s: first_map(s, source, FILE_B))
    assert again == first
    assert slots(database, workspace) == {"call_drop_rate": 1, "pscell_change_sr": 2}


def test_a_second_source_reuses_slots_and_new_kpis_get_new_ones(database: Database) -> None:
    with database.admin() as admin:
        workspace = new_workspace(admin)
    one, two = add_source(database, workspace), add_source(database, workspace, "mailbox")
    in_workspace(database, workspace, lambda s: first_map(s, one, FILE_A))
    second = in_workspace(database, workspace, lambda s: first_map(s, two, FILE_B))
    assert second is not None
    by_header = {c.header: c.slot for c in second.columns}
    assert by_header["Call Drop Rate (%)"] == 1
    assert by_header["Cell Availability (%)"] == 3
    assert [c.header for c in second.columns][:2] == ["Date", "Cell Name"]
    assert slots(database, workspace) == {"call_drop_rate": 1, "pscell_change_sr": 2, "cell_availability": 3}
    with database.admin() as admin:
        count = admin.execute(
            "SELECT count(*) FROM kpi.definition WHERE workspace_id = %s", (workspace,)
        ).fetchone()
    assert count == (3,)


def test_the_slots_of_another_workspace_are_separate(database: Database) -> None:
    with database.admin() as admin:
        a, b = new_workspace(admin), new_workspace(admin)
    sa, sb = add_source(database, a), add_source(database, b)
    in_workspace(database, a, lambda s: first_map(s, sa, FILE_B))
    made = in_workspace(database, b, lambda s: first_map(s, sb, FILE_A))
    assert made is not None
    assert slots(database, b) == {"call_drop_rate": 1, "pscell_change_sr": 2}
    assert in_workspace(database, b, lambda s: current_map(s, sa)) is None
    assert in_workspace(database, a, lambda s: current_map(s, sb)) is None


def test_no_pack_means_no_map(database: Database) -> None:
    with database.admin() as admin:
        workspace = new_workspace(admin)
    source = add_source(database, workspace)
    assert in_workspace(database, workspace, lambda s: first_map(s, source, ["DATE_ID", "NE_NAME"])) is None
    assert in_workspace(database, workspace, lambda s: current_map(s, source)) is None
    assert slots(database, workspace) == {}


def test_saving_makes_a_new_version_and_keeps_the_old_one(database: Database) -> None:
    with database.admin() as admin:
        workspace = new_workspace(admin)
    source = add_source(database, workspace)
    first = in_workspace(database, workspace, lambda s: first_map(s, source, FILE_A))
    assert first is not None
    edited = (*first.columns, ColumnAssignment("Site", "ignored", None))
    saved = in_workspace(database, workspace, lambda s: save_map(s, source, edited, None))
    assert (saved.version, saved.vendor_pack) == (2, "huawei_nr_daily")
    now = in_workspace(database, workspace, lambda s: current_map(s, source))
    assert now == saved
    assert now.columns[-1] == ColumnAssignment("Site", "ignored", None)
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT version FROM kpi.column_map WHERE workspace_id = %s ORDER BY version", (workspace,)
        ).fetchall()
    assert rows == [(1,), (2,)]


def test_a_source_of_another_workspace_is_not_found(database: Database) -> None:
    with database.admin() as admin:
        a, b = new_workspace(admin), new_workspace(admin)
    foreign = add_source(database, a)
    with pytest.raises(MapSourceMissingError):
        in_workspace(database, b, lambda s: save_map(s, foreign, [], None))
    with pytest.raises(MapSourceMissingError):
        in_workspace(database, b, lambda s: first_map(s, foreign, FILE_A))


def test_the_catalogue_reads_back_as_kpi_infos(database: Database) -> None:
    with database.admin() as admin:
        workspace = new_workspace(admin)
    source = add_source(database, workspace)
    in_workspace(database, workspace, lambda s: first_map(s, source, FILE_B))
    infos = in_workspace(database, workspace, kpi_infos)
    assert (infos[2].name, infos[2].agg, infos[2].weight_slot) == ("Call drop rate", "ratio", None)
    assert infos[1].agg == "availability"


# Database tests for column maps: version one from a pack, slots reused across sources, new versions, tenancy.
