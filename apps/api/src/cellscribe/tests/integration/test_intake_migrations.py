import shutil
from collections.abc import Iterator
from pathlib import Path

import psycopg
import pytest
from alembic import command
from alembic.script import ScriptDirectory

from cellscribe.tests.integration.harness import Database, alembic_config, migrate, rollback
from cellscribe.tests.integration.migration_tools import (
    add_chain,
    column_names,
    fill_new_columns,
    new_workspace,
    scratch_database,
    version,
)

pytestmark = pytest.mark.integration

STEPS = [
    "p51_01",
    "p51_02",
    "p51_03",
    "p51_04",
    "p51_05",
    "p51_06",
    "p51_07",
    "p51_08",
    "p51_09",
    "p51_10",
    "p51_11",
    "p52_01",
    "p52_02",
    "p52_03",
    "p52_04",
    "p52_05",
    "p52_06",
    "p52_07",
    "p52_08",
    "p52_09",
    "p53_01",
    "p53_02",
    "p53_03",
    "p53_04",
    "p53_05",
    "p53_06",
    "p53_07",
    "p54_01",
    "p54_02",
    "p54_03",
    "p54_04",
    "p54_05",
    "p54_06",
    "p54_07",
]
VERSIONS = Path(__file__).resolve().parents[2] / "migrations"
FILE_RULE = (
    "INSERT INTO intake.file_rule (workspace_id, media_type, max_bytes, version) VALUES (%s, %s, %s, 3)"
)
RULE = "INSERT INTO intake.file_rule (workspace_id, media_type, max_bytes) VALUES (%s, %s, %s)"


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database) as name:
        yield name


def test_the_chain_runs_from_p44_13_to_one_head(database: Database) -> None:
    script = ScriptDirectory.from_config(alembic_config(database))
    assert len(script.get_heads()) == 1
    ordered = list(reversed(list(script.walk_revisions())))
    names = [rev.revision for rev in ordered]
    start = names.index("p44_13")
    assert names[start : start + len(STEPS) + 1] == ["p44_13", *STEPS]
    for before, rev in zip(ordered[start:], ordered[start + 1 :], strict=False):
        assert rev.down_revision == before.revision


def test_every_step_applies_and_rolls_back_alone(database: Database, scratch: str) -> None:
    migrate(database, "p44_13", scratch)
    for step in STEPS:
        migrate(database, step, scratch)
        rollback(database, "-1", scratch)
        migrate(database, step, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == STEPS[-1]


def test_the_whole_chain_round_trips_with_rows_present(database: Database, scratch: str) -> None:
    migrate(database, "p44_13", scratch)
    with database.admin(scratch) as admin:
        base = add_chain(admin)
        admin.execute(FILE_RULE, (base.workspace, "text/csv", 52428800))
        admin.execute(FILE_RULE, (base.workspace, "application/zip", 30000000))
        admin.execute(FILE_RULE, (base.workspace, "application/x", 1000))
    migrate(database, "head", scratch)
    with database.admin(scratch) as admin:
        sizes = admin.execute("SELECT max_bytes FROM intake.file_rule ORDER BY max_bytes").fetchall()
        assert sizes == [(5000000,), (25000000,), (50000000,)]
        assert "version" not in column_names(admin, "intake.file_rule")
        fill_new_columns(admin, base)
    rollback(database, "p44_13", scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == "p44_13"
        counts = admin.execute(
            "SELECT (SELECT count(*) FROM intake.file), (SELECT count(*) FROM intake.mail_message), "
            "(SELECT count(*) FROM intake.attachment)"
        ).fetchone()
        assert counts == (2, 1, 1)
        assert "version" in column_names(admin, "intake.file_rule")
        assert admin.execute("SELECT to_regclass('intake.file_rule_set')").fetchone() == (None,)
        assert not {"job_id", "replaces_load_id"} & column_names(admin, "intake.file")
    migrate(database, "head", scratch)
    with database.admin(scratch) as admin:
        assert admin.execute("SELECT count(*) FROM intake.file_rule_set").fetchone() == (0,)
        assert admin.execute("SELECT count(*) FROM intake.mail_message").fetchone() == (1,)


def test_the_size_check_follows_the_contract_and_the_old_one_returns(
    database: Database, scratch: str
) -> None:
    migrate(database, "head", scratch)
    with database.admin(scratch) as admin:
        ws = new_workspace(admin)
        for good in (5000000, 10000000, 25000000, 50000000):
            admin.execute(RULE, (ws, f"t/{good}", good))
        for bad in (52428800, 25000001, 1, 0):
            with pytest.raises(psycopg.errors.CheckViolation):
                admin.execute(RULE, (ws, f"t/{bad}", bad))
    rollback(database, "p51_07", scratch)
    with database.admin(scratch) as admin:
        admin.execute(RULE, (ws, "t/wide", 52428800))


@pytest.fixture
def broken_copy(tmp_path: Path) -> Path:
    copy = tmp_path / "migrations"
    shutil.copytree(VERSIONS, copy, ignore=shutil.ignore_patterns("__pycache__"))
    target = copy / "versions" / "p51_04_attachment_verdict.py"
    target.write_text(target.read_text().replace("]\nDOWNGRADE", '    "SELECT 1 / 0",\n]\nDOWNGRADE', 1))
    return copy


def test_a_step_that_fails_part_way_leaves_nothing(
    database: Database, scratch: str, broken_copy: Path
) -> None:
    migrate(database, "p44_13", scratch)
    config = alembic_config(database, scratch)
    config.set_main_option("script_location", str(broken_copy))
    with pytest.raises(Exception, match="division by zero"):
        command.upgrade(config, "head")
    with database.admin(scratch) as admin:
        assert version(admin) == "p44_13"
        assert "verdict" not in column_names(admin, "intake.attachment")
        assert "job_id" not in column_names(admin, "intake.file")
        assert admin.execute("SELECT to_regclass('intake.file_rule_set')").fetchone() == (None,)


# Batch 5.1 migrations: the chain, each step both ways, the round trip with rows, size checks, a failed run.
