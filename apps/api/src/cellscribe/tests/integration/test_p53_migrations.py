import shutil
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.script import ScriptDirectory

from cellscribe.tests.integration.harness import Database, alembic_config, migrate, rollback
from cellscribe.tests.integration.migration_tools import column_names, scratch_database, version
from cellscribe.tests.integration.p53_tools import add_base_world, add_group_and_issue, add_p53_world

pytestmark = pytest.mark.integration

STEPS = [f"p53_0{n}" for n in range(1, 8)]
HEAD = "p59_11"
VERSIONS = Path(__file__).resolve().parents[2] / "migrations"
NEW_TABLES = ("analysis.run_load", "analysis.run_step", "analysis.cause_type", "analysis.load_run")
RUN_COLUMNS = {"version", "cell_count", "job_id"}
GROUP_COLUMNS = {"site_count", "kpi_slots", "family", "confidence_pct"}
ISSUE_COLUMNS = {"band_low", "band_high", "gap", "failed", "users", "group_id", "not_enough_data"}
DEFINITION_COLUMNS = {"impact_unit", "attempt_noun", "user_note", "users_slot"}


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database) as name:
        yield name


def test_the_p53_steps_chain_on_p52_09_to_one_head(database: Database) -> None:
    script = ScriptDirectory.from_config(alembic_config(database))
    assert len(script.get_heads()) == 1
    names = [rev.revision for rev in reversed(list(script.walk_revisions()))]
    start = names.index("p52_09")
    assert names[start : start + len(STEPS) + 1] == ["p52_09", *STEPS]
    for before, step in zip(["p52_09", *STEPS[:-1]], STEPS, strict=True):
        revision = script.get_revision(step)
        assert revision is not None
        assert revision.down_revision == before


def test_every_step_applies_and_rolls_back_alone(database: Database, scratch: str) -> None:
    migrate(database, "p52_09", scratch)
    for step in STEPS:
        migrate(database, step, scratch)
        rollback(database, "-1", scratch)
        migrate(database, step, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == STEPS[-1]


def test_up_down_up_with_rows_present(database: Database, scratch: str) -> None:
    migrate(database, "p52_09", scratch)
    with database.admin(scratch) as admin:
        add_base_world(admin)
    migrate(database, "head", scratch)
    with database.admin(scratch) as admin:
        assert admin.execute("SELECT version, cell_count, job_id FROM analysis.run").fetchone() == (
            1,
            0,
            None,
        )
        assert admin.execute("SELECT attempt_noun FROM kpi.definition").fetchone() == ("attempts",)
        full_world, full_run = add_p53_world(admin)
        add_group_and_issue(admin, full_world, full_run)
    rollback(database, "p52_09", scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == "p52_09"
        for table in NEW_TABLES:
            assert admin.execute("SELECT to_regclass(%s)", (table,)).fetchone() == (None,), table
        assert not RUN_COLUMNS & column_names(admin, "analysis.run")
        assert not GROUP_COLUMNS & column_names(admin, "analysis.episode_group")
        assert not ISSUE_COLUMNS & column_names(admin, "analysis.issue")
        assert not DEFINITION_COLUMNS & column_names(admin, "kpi.definition")
        assert admin.execute("SELECT count(*) FROM analysis.run").fetchone() == (2,)
        assert admin.execute("SELECT count(*) FROM analysis.issue").fetchone() == (1,)
        assert admin.execute("SELECT count(*) FROM analysis.episode_group").fetchone() == (1,)
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == HEAD
        assert admin.execute("SELECT count(*) FROM analysis.run_step").fetchone() == (0,)
        assert admin.execute("SELECT count(*) FROM analysis.issue WHERE not_enough_data").fetchone() == (0,)


@pytest.fixture
def broken_copy(tmp_path: Path) -> Path:
    copy = tmp_path / "migrations"
    shutil.copytree(VERSIONS, copy, ignore=shutil.ignore_patterns("__pycache__"))
    target = copy / "versions" / "p53_01_run_detail.py"
    target.write_text(target.read_text().replace("]\nDOWNGRADE", '    "SELECT 1 / 0",\n]\nDOWNGRADE', 1))
    return copy


def test_a_step_that_fails_part_way_leaves_nothing(
    database: Database, scratch: str, broken_copy: Path
) -> None:
    migrate(database, "p52_09", scratch)
    config = alembic_config(database, scratch)
    config.set_main_option("script_location", str(broken_copy))
    with pytest.raises(Exception, match="division by zero"):
        command.upgrade(config, "head")
    with database.admin(scratch) as admin:
        assert version(admin) == "p52_09"
        for table in NEW_TABLES:
            assert admin.execute("SELECT to_regclass(%s)", (table,)).fetchone() == (None,), table
        assert not RUN_COLUMNS & column_names(admin, "analysis.run")
        assert not GROUP_COLUMNS & column_names(admin, "analysis.episode_group")
        assert not DEFINITION_COLUMNS & column_names(admin, "kpi.definition")


# Batch 5.3 migrations: the chain, each step both ways, the round trip with rows, a failed run.
