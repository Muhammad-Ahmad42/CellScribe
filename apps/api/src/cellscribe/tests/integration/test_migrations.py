from collections.abc import Iterator

import pytest
from alembic.script import ScriptDirectory
from psycopg import sql

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import (
    Database,
    alembic_config,
    bootstrap,
    migrate,
    rollback,
)

pytestmark = pytest.mark.integration

DRY_RUN = "cellscribe_dry_run"
OUR_SCHEMAS = (
    "core",
    "audit",
    "intake",
    "net",
    "kpi",
    "analysis",
    "ai",
    "workflow",
    "delivery",
    "field",
    "commercial",
    "agent",
)


@pytest.fixture
def dry_run(database: Database) -> Iterator[str]:
    with database.admin() as admin:
        admin.execute(f"CREATE DATABASE {DRY_RUN}")
    try:
        bootstrap(database, DRY_RUN)
        yield DRY_RUN
    finally:
        with database.admin() as admin:
            admin.execute(f"DROP DATABASE {DRY_RUN} WITH (FORCE)")


def _schemas(database: Database, name: str) -> set[str]:
    with database.admin(name) as admin:
        rows = admin.execute(
            "SELECT nspname FROM pg_namespace WHERE nspname = ANY(%s)", (list(OUR_SCHEMAS),)
        ).fetchall()
    return {str(row[0]) for row in rows}


def _revisions(database: Database, name: str) -> list[str]:
    script = ScriptDirectory.from_config(alembic_config(database, name))
    return [rev.revision for rev in reversed(list(script.walk_revisions()))]


def test_every_migration_applies_and_rolls_back(database: Database, dry_run: str) -> None:
    migrate(database, "head", dry_run)
    assert _schemas(database, dry_run) == set(OUR_SCHEMAS)
    rollback(database, "base", dry_run)
    assert _schemas(database, dry_run) == set()
    migrate(database, "head", dry_run)
    assert _schemas(database, dry_run) == set(OUR_SCHEMAS)


def test_each_step_rolls_back_alone(database: Database, dry_run: str) -> None:
    revisions = _revisions(database, dry_run)
    assert revisions[0] == "mvp0_01"
    for revision in revisions:
        migrate(database, revision, dry_run)
        rollback(database, "-1", dry_run)
        migrate(database, revision, dry_run)
    rollback(database, "base", dry_run)
    assert _schemas(database, dry_run) == set()


@pytest.mark.parametrize(
    ("revision", "table", "insert"),
    [
        (
            "p3_02",
            "audit.event",
            "INSERT INTO audit.event (workspace_id, seq, actor, action, target, "
            "prev_hash, hash) VALUES (%s, 1, 'system', 'x', 'y', '\\x00', '\\x00')",
        ),
        (
            "p3_03",
            "audit.platform_event",
            "INSERT INTO audit.platform_event (seq, actor, action, target, "
            "prev_hash, hash) VALUES (1, 'system', 'x', 'y', '\\x00', '\\x00')",
        ),
    ],
)
def test_a_downgrade_refuses_to_drop_a_chain_with_rows(
    database: Database, dry_run: str, revision: str, table: str, insert: str
) -> None:
    migrate(database, revision, dry_run)
    with database.admin(dry_run) as admin, admin.transaction():
        organisation, workspace = uuid7(), uuid7()
        admin.execute("INSERT INTO core.organisation (id, name) VALUES (%s, 'Org')", (organisation,))
        admin.execute(
            "INSERT INTO core.workspace (id, organisation_id, name, data_region) VALUES (%s, %s, 'W', 'eu')",
            (workspace, organisation),
        )
        admin.execute("SET LOCAL session_replication_role = replica")
        admin.execute(insert, (workspace,) if "%s" in insert else None)
    with pytest.raises(Exception, match=f"audit-chain-not-empty: {table}"):
        rollback(database, "p3_01", dry_run)
    with database.admin(dry_run) as admin:
        assert admin.execute("SELECT version_num FROM public.alembic_version").fetchone() == (revision,)
        count = sql.SQL("SELECT count(*) FROM {}").format(sql.Identifier(*table.split(".")))
        assert admin.execute(count).fetchone() == (1,)


def test_migrations_refuse_a_database_without_the_bootstrap(database: Database) -> None:
    with database.admin() as admin:
        admin.execute("CREATE DATABASE cellscribe_unprepared")
    try:
        with pytest.raises(Exception, match=r"permission denied|bootstrap"):
            migrate(database, "head", "cellscribe_unprepared")
    finally:
        with database.admin() as admin:
            admin.execute("DROP DATABASE cellscribe_unprepared WITH (FORCE)")


# Migration dry run: up to the head, down to the base and back, step by step, on a fresh database.
