import shutil
from collections.abc import Iterator
from pathlib import Path

import psycopg
import pytest
from alembic import command
from alembic.script import ScriptDirectory

from cellscribe.tests.integration.harness import Admin, Database, alembic_config, migrate, rollback
from cellscribe.tests.integration.migration_tools import column_names, scratch_database, version
from cellscribe.tests.integration.p52_tools import World, add_everything, add_world

pytestmark = pytest.mark.integration

STEPS = [f"p52_0{n}" for n in range(1, 10)]
VERSIONS = Path(__file__).resolve().parents[2] / "migrations"
HEAD = "p59_09"
NEW_TABLES = (
    "intake.source_test",
    "intake.source_test_reject",
    "intake.duplicate",
    "kpi.load_row",
    "net.topology_import",
    "net.topology_reject",
)


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database) as name:
        yield name


def test_the_p52_steps_chain_on_p51_11_to_one_head(database: Database) -> None:
    script = ScriptDirectory.from_config(alembic_config(database))
    assert len(script.get_heads()) == 1
    names = [rev.revision for rev in reversed(list(script.walk_revisions()))]
    start = names.index("p51_11")
    assert names[start : start + len(STEPS) + 1] == ["p51_11", *STEPS]
    for before, step in zip(["p51_11", *STEPS[:-1]], STEPS, strict=True):
        revision = script.get_revision(step)
        assert revision is not None
        assert revision.down_revision == before


def test_every_step_applies_and_rolls_back_alone(database: Database, scratch: str) -> None:
    migrate(database, "p51_11", scratch)
    for step in STEPS:
        migrate(database, step, scratch)
        rollback(database, "-1", scratch)
        migrate(database, step, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == "p52_09"


def fill_p52_rows(admin: Admin, world: World) -> None:
    admin.execute("UPDATE intake.file SET failure_code = 'archive_limits' WHERE id = %s", (world.file,))
    admin.execute(
        "UPDATE intake.load SET state = 'failed', failure_code = 'type_not_allowed', slots = '{1,2}', "
        "slash_zero = 3, nil = 4, columns_unmapped = 5 WHERE id = %s",
        (world.load,),
    )
    add_everything(admin, world)
    admin.execute(
        "INSERT INTO kpi.cell_day (workspace_id, cell_id, period_start, load_id, val, why) "
        "VALUES (%s, %s, date_trunc('day', now()), %s, '{1,NULL}', '{NULL,2}')",
        (world.workspace, world.cell, world.load),
    )


def test_up_down_up_with_rows_present(database: Database, scratch: str) -> None:
    migrate(database, "p51_11", scratch)
    with database.admin(scratch) as admin:
        world = add_world(admin)
        admin.execute(
            "UPDATE intake.file SET state = 'failed', failure_code = 'rows_rejected' WHERE id = %s",
            (world.file,),
        )
    migrate(database, "head", scratch)
    with database.admin(scratch) as admin:
        fill_p52_rows(admin, world)
    rollback(database, "p51_11", scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == "p51_11"
        assert not {"slots", "failure_code", "slash_zero", "nil", "columns_unmapped"} & column_names(
            admin, "intake.load"
        )
        assert "why" not in column_names(admin, "kpi.cell_day")
        for table in NEW_TABLES:
            assert admin.execute("SELECT to_regclass(%s)", (table,)).fetchone() == (None,), table
        kept = admin.execute("SELECT state, failure_code FROM intake.file WHERE id = %s", (world.file,))
        assert kept.fetchone() == ("failed", "format_not_recognised")
        assert admin.execute("SELECT count(*) FROM kpi.cell_day").fetchone() == (1,)
        assert admin.execute("SELECT count(*) FROM intake.load").fetchone() == (1,)
        for name in (
            "intake.due_report_checks()",
            "intake.stalled_files()",
            "kpi.merge_slots(anyarray, anyarray, smallint[])",
        ):
            assert admin.execute("SELECT to_regprocedure(%s)", (name,)).fetchone() == (None,), name
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == HEAD
        assert admin.execute("SELECT slash_zero, nil, columns_unmapped FROM intake.load").fetchone() == (
            0,
            0,
            0,
        )


@pytest.fixture
def broken_copy(tmp_path: Path) -> Path:
    copy = tmp_path / "migrations"
    shutil.copytree(VERSIONS, copy, ignore=shutil.ignore_patterns("__pycache__"))
    target = copy / "versions" / "p52_05_topology_import.py"
    target.write_text(target.read_text().replace("]\nDOWNGRADE", '    "SELECT 1 / 0",\n]\nDOWNGRADE', 1))
    return copy


def test_a_step_that_fails_part_way_leaves_nothing(
    database: Database, scratch: str, broken_copy: Path
) -> None:
    migrate(database, "p51_11", scratch)
    config = alembic_config(database, scratch)
    config.set_main_option("script_location", str(broken_copy))
    with pytest.raises(Exception, match="division by zero"):
        command.upgrade(config, "head")
    with database.admin(scratch) as admin:
        assert version(admin) == "p51_11"
        assert "slots" not in column_names(admin, "intake.load")
        assert "why" not in column_names(admin, "kpi.cell_day")
        for table in NEW_TABLES:
            assert admin.execute("SELECT to_regclass(%s)", (table,)).fetchone() == (None,), table
        assert admin.execute(
            "SELECT to_regprocedure('kpi.merge_slots(anyarray, anyarray, smallint[])')"
        ).fetchone() == (None,)
        world = add_world(admin)
        with pytest.raises(psycopg.errors.CheckViolation):
            admin.execute(
                "UPDATE intake.file SET failure_code = 'archive_limits' WHERE id = %s", (world.file,)
            )


# Batch 5.2 migrations: the chain, each step both ways, the round trip with rows, a failed run.
