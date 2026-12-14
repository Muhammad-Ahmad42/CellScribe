from collections.abc import Iterator
from typing import NamedTuple
from uuid import UUID

import psycopg
import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.p52_tools import World
from cellscribe.tests.integration.p53_tools import add_group_and_issue, add_p53_world

pytestmark = pytest.mark.integration

STEP = "INSERT INTO analysis.run_step (workspace_id, run_id, key, state) VALUES (%s, %s, %s, %s)"
CAUSE_TYPE = (
    "INSERT INTO analysis.cause_type (id, workspace_id, code, family, name) VALUES (%s, %s, %s, %s, 'n')"
)
DEFINITION_UPDATE = "UPDATE kpi.definition SET {} WHERE workspace_id = %s"
KEYS = ["check_data_health", "compare_baselines", "match_signatures", "rank_impact", "find_causes"]


class Setup(NamedTuple):
    admin: Admin
    world: World
    run: UUID


@pytest.fixture
def setup(database: Database) -> Iterator[Setup]:
    with database.admin() as admin:
        world, run = add_p53_world(admin)
        yield Setup(admin, world, run)


def refused(
    admin: Admin, statement: str, params: tuple[object, ...] = ()
) -> type[psycopg.errors.IntegrityError]:
    with pytest.raises((psycopg.errors.CheckViolation, psycopg.errors.UniqueViolation)) as caught:
        admin.execute(statement, params)
    return caught.type


def test_run_columns_start_at_version_one(setup: Setup) -> None:
    row = setup.admin.execute(
        "SELECT version, cell_count, job_id FROM analysis.run WHERE id = %s", (setup.run,)
    )
    assert row.fetchone() == (1, 0, None)
    refused(setup.admin, "UPDATE analysis.run SET version = 0 WHERE id = %s", (setup.run,))
    refused(setup.admin, "UPDATE analysis.run SET cell_count = -1 WHERE id = %s", (setup.run,))


@pytest.mark.parametrize(("key", "state"), [("nonsense", "done"), ("find_causes", "paused")])
def test_a_step_outside_the_contract_enums_is_refused(setup: Setup, key: str, state: str) -> None:
    refused(setup.admin, STEP, (setup.world.workspace, setup.run, key, state))


def test_every_contract_key_and_state_is_accepted_and_a_step_is_unique_per_run(setup: Setup) -> None:
    admin, ws, run = setup.admin, setup.world.workspace, setup.run
    for key in (*KEYS, "write_notes", "check_numbers"):
        admin.execute(STEP, (ws, run, key, "not_run"))
    for state in ("waiting", "running", "done", "failed", "not_run"):
        admin.execute("UPDATE analysis.run_step SET state = %s WHERE key = 'rank_impact'", (state,))
    assert refused(admin, STEP, (ws, run, "rank_impact", "done")) is psycopg.errors.UniqueViolation
    refused(admin, "UPDATE analysis.run_step SET warnings = '{}' WHERE key = 'read_files'")
    refused(admin, "UPDATE analysis.run_step SET started_at = now(), finished_at = now() - interval '1 hour'")


def test_issue_columns_refuse_bad_values(setup: Setup) -> None:
    add_group_and_issue(setup.admin, setup.world, setup.run)
    refused(setup.admin, "UPDATE analysis.issue SET lowest_in_days = %s WHERE run_id = %s", (91, setup.run))
    refused(setup.admin, "UPDATE analysis.issue SET baseline_days = %s WHERE run_id = %s", (-1, setup.run))
    refused(setup.admin, "UPDATE analysis.issue SET failed = %s WHERE run_id = %s", (-1, setup.run))
    refused(setup.admin, "UPDATE analysis.issue SET users_missing = %s WHERE run_id = %s", ("", setup.run))
    row = setup.admin.execute("SELECT not_enough_data FROM analysis.issue WHERE run_id = %s", (setup.run,))
    assert row.fetchone() == (False,)


def test_group_columns_refuse_bad_values(setup: Setup) -> None:
    add_group_and_issue(setup.admin, setup.world, setup.run)
    refused(setup.admin, "UPDATE analysis.episode_group SET family = %s", ("radio",))
    refused(setup.admin, "UPDATE analysis.episode_group SET confidence_pct = %s", (101,))
    refused(setup.admin, "UPDATE analysis.episode_group SET site_count = %s", (0,))


def test_cause_types_are_unique_per_workspace_and_in_the_eight_families(setup: Setup) -> None:
    admin, ws = setup.admin, setup.world.workspace
    assert refused(admin, CAUSE_TYPE, (uuid7(), ws, "c1", "capacity")) is psycopg.errors.UniqueViolation
    refused(admin, CAUSE_TYPE, (uuid7(), ws, "c2", "radio"))
    refused(admin, "UPDATE analysis.cause_type SET position = -1")
    admin.execute(CAUSE_TYPE, (uuid7(), ws, "c3", "power"))


def test_kpi_impact_columns_follow_the_contract(setup: Setup) -> None:
    admin, ws = setup.admin, setup.world.workspace
    for unit in ("failed", "drops", "users"):
        admin.execute(DEFINITION_UPDATE.format("impact_unit = %s"), (unit, ws))
    for bad in ("impact_unit = 'score'", "attempt_noun = ''", "user_note = ''"):
        refused(admin, DEFINITION_UPDATE.format(bad), (ws,))
    admin.execute(DEFINITION_UPDATE.format("users_slot = 1, user_note = 'n'"), (ws,))
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        admin.execute(DEFINITION_UPDATE.format("users_slot = 9"), (ws,))


# Batch 5.3 schema: the check constraints, defaults and uniqueness of the new columns and tables.
