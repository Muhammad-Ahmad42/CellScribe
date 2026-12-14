import json
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Admin
from cellscribe.tests.integration.p52_tools import World, add_world

RUN = (
    "INSERT INTO analysis.run (id, workspace_id, kind, day, model_versions, state) "
    "VALUES (%s, %s, 'daily', current_date, '{}', %s)"
)
DEFINITION = (
    "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg) "
    "VALUES (%s, %s, %s, 'KPI', '%%', 'higher', 'ratio')"
)
GROUP = (
    "INSERT INTO analysis.episode_group (id, workspace_id, run_id, name, severity, started_on, cell_count, "
    "impact) VALUES (%s, %s, %s, 'Group', 'major', current_date, 2, 1)"
)
ISSUE = (
    "INSERT INTO analysis.issue (id, workspace_id, run_id, cell_id, slot, day, impact, rank, severity) "
    "VALUES (%s, %s, %s, %s, 1, current_date, 1, 1, 'major')"
)


def add_run(admin: Admin, world: World, state: str = "done") -> UUID:
    run = uuid7()
    admin.execute(RUN, (run, world.workspace, state))
    return run


def add_base_world(admin: Admin) -> tuple[World, UUID]:
    world = add_world(admin)
    admin.execute(DEFINITION, (world.workspace, 1, "k1"))
    return world, add_run(admin, world)


def add_p53_world(admin: Admin) -> tuple[World, UUID]:
    world, run = add_base_world(admin)
    admin.execute("INSERT INTO analysis.run_load VALUES (%s, %s, %s)", (world.workspace, run, world.load))
    admin.execute(
        "INSERT INTO analysis.run_step (workspace_id, run_id, key, state, figure, done_by_load) "
        "VALUES (%s, %s, 'read_files', 'done', %s, true)",
        (world.workspace, run, json.dumps({"value": 92, "of": 100, "unit": "points"})),
    )
    admin.execute(
        "INSERT INTO analysis.cause_type (id, workspace_id, code, family, name) "
        "VALUES (%s, %s, 'c1', 'transport', 'Transport')",
        (uuid7(), world.workspace),
    )
    return world, run


def add_group_and_issue(admin: Admin, world: World, run: UUID) -> UUID:
    group = uuid7()
    admin.execute(GROUP, (group, world.workspace, run))
    admin.execute(ISSUE, (uuid7(), world.workspace, run, world.cell))
    admin.execute(
        "UPDATE analysis.issue SET group_id = %s, band_low = 1, band_high = 2, failed = 3, "
        "failed_missing = NULL, severity_reason = 'long' WHERE run_id = %s",
        (group, run),
    )
    admin.execute(
        "UPDATE analysis.episode_group SET family = 'transport', kpi_slots = '{1}', site_count = 2, "
        "confidence_pct = 80 WHERE id = %s",
        (group,),
    )
    return group


# Helpers for the batch 5.3 migration tests: a workspace with a run, its load, a step, a cause type.
