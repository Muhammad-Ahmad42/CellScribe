import asyncio

import pytest

from cellscribe.core.jobs import upkeep_kinds
from cellscribe.core.jobs.catalogue import STEP_TEXT
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import enqueue_platform, registry_with, work_once
from cellscribe.tests.integration.p52_tools import add_everything, add_world, hold

pytestmark = pytest.mark.integration

NEW_PURGES = (
    "intake.purge_duplicates",
    "intake.purge_source_tests",
    "core.purge_topology_rejects",
    "core.purge_load_rows",
)
OWNERS = {
    "intake.duplicate": "SELECT DISTINCT workspace_id FROM intake.duplicate",
    "intake.source_test": "SELECT DISTINCT workspace_id FROM intake.source_test",
    "net.topology_reject": "SELECT DISTINCT workspace_id FROM net.topology_reject",
    "kpi.load_row": "SELECT DISTINCT workspace_id FROM kpi.load_row",
}


def test_the_purge_kind_runs_the_four_new_purges_and_skips_a_held_workspace(database: Database) -> None:
    with database.admin() as admin:
        plain, held = add_world(admin), add_world(admin)
        add_everything(admin, plain, "6 years")
        add_everything(admin, held, "6 years")
        hold(admin, held.workspace)
    enqueue_platform(database, "purge")
    assert asyncio.run(
        work_once(database, registry_with("purge", upkeep_kinds.purge, "platform"), "platform")
    )
    with database.admin() as admin:
        for table, query in OWNERS.items():
            rows = admin.execute(query).fetchall()
            owners = {row[0] for row in rows}
            assert plain.workspace not in owners, table
            assert held.workspace in owners, table


def test_every_purge_has_its_step_text() -> None:
    for name in NEW_PURGES:
        assert name in upkeep_kinds.PURGES
        assert name.split(".", 1)[1] in STEP_TEXT


# The purge kind's four new purges: old rows go, a held workspace keeps its rows, each step has its text.
