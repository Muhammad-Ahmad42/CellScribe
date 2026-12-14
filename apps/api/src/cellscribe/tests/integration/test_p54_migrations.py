from collections.abc import Iterator
from uuid import UUID

import pytest
from alembic.script import ScriptDirectory

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Admin, Database, alembic_config, migrate, rollback
from cellscribe.tests.integration.job_tools import SCHEDULER, new_workspace
from cellscribe.tests.integration.migration_tools import scratch_database, version
from cellscribe.tests.integration.samples import Row, sample_row
from cellscribe.tests.integration.samples import seed as seed_row

pytestmark = pytest.mark.integration

STEPS = [f"p54_0{n}" for n in range(1, 8)]
OLD = "2020-01-01T00:00:00+00:00"


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database) as name:
        yield name


def add_packet(admin: Admin, workspace: UUID, kind: str = "issue") -> UUID:
    packet = uuid7()
    found = sample_row(admin, "ai.facts_packet", workspace)
    values = {**found.values, "id": str(packet), "owner_kind": kind, "issue_id": str(uuid7())}
    seed_row(admin, Row("ai.facts_packet", values))
    return packet


def test_the_p54_steps_chain_on_p53_07_to_one_head(database: Database) -> None:
    script = ScriptDirectory.from_config(alembic_config(database))
    assert len(script.get_heads()) == 1
    for before, step in zip(["p53_07", *STEPS[:-1]], STEPS, strict=True):
        revision = script.get_revision(step)
        assert revision is not None
        assert revision.down_revision == before


def test_every_step_goes_up_and_down_and_the_whole_chain_too(database: Database, scratch: str) -> None:
    migrate(database, "p53_07", scratch)
    for step in STEPS:
        migrate(database, step, scratch)
        rollback(database, "-1", scratch)
        migrate(database, step, scratch)
    rollback(database, "p53_07", scratch)
    migrate(database, "p54_07", scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == "p54_07"


def test_cs_app_cannot_change_a_packets_facts_or_hash(database: Database) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        packet = add_packet(admin, workspace)
    as_app = As(workspace=workspace)
    for change in ("facts = '{}'::jsonb", "hash = 'x'", "removed_at = now()"):
        statement = "UPDATE ai.facts_packet SET " + change + " WHERE id = :p"  # noqa: S608
        found = run(database, statement, {"p": packet}, as_app)
        assert refusal(found) == "42501"
    assert scalar(database, "SELECT count(*) FROM ai.facts_packet WHERE id = :p", {"p": packet}, as_app) == 1


def test_cs_support_cannot_read_model_calls(database: Database) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        seed_row(admin, sample_row(admin, "ai.model_call", workspace))
    found = run(database, "SELECT id FROM ai.model_call", None, As(login="cs_support", workspace=workspace))
    assert refusal(found) == "42501"


def test_the_prune_skips_held_workspaces_and_young_rows(database: Database) -> None:
    held, free = new_workspace(database), new_workspace(database)
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.workspace SET settings = settings || '{\"retention_hold\": true}' WHERE id = %s",
            (held,),
        )
        for workspace in (held, free):
            for created in (OLD, "2099-01-01T00:00:00+00:00"):
                found = sample_row(admin, "ai.model_call", workspace)
                seed_row(admin, Row(found.table, {**found.values, "id": str(uuid7()), "created_at": created}))
    assert refusal(scalar(database, "SELECT core.prune_model_calls()", None, As(workspace=free))) == "42501"
    pruned = scalar(database, "SELECT core.prune_model_calls()", None, SCHEDULER)
    assert isinstance(pruned, int)
    assert pruned >= 1
    count = "SELECT count(*) FROM ai.model_call WHERE workspace_id = %s"
    with database.admin() as admin:
        assert admin.execute(count, (held,)).fetchone() == (2,)
        assert admin.execute(count, (free,)).fetchone() == (1,)
        event = admin.execute("SELECT 1 FROM audit.platform_event WHERE action = 'retention.pruned'")
        assert event.fetchone() is not None


def test_ai_fact_is_forced_to_the_workspace(database: Database) -> None:
    one, two = new_workspace(database), new_workspace(database)
    with database.admin() as admin:
        packet = add_packet(admin, one)
        admin.execute(
            "INSERT INTO ai.fact (id, workspace_id, packet_id, key, kind) "
            "VALUES ('kpi_value.abc', %s, %s, 'k', 'count')",
            (one, packet),
        )
        flags = admin.execute(
            "SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE oid = 'ai.fact'::regclass"
        )
        assert flags.fetchone() == (True, True)
    count = "SELECT count(*) FROM ai.fact"
    assert scalar(database, count, None, As(workspace=one)) == 1
    assert scalar(database, count, None, As(workspace=two)) == 0
    insert = (
        "INSERT INTO ai.fact (id, workspace_id, packet_id, key, kind) "
        "VALUES ('kpi_value.x', :w, :p, 'k2', 'count')"
    )
    assert refusal(run(database, insert, {"w": one, "p": packet}, As(workspace=two))) is not None
    assert run(database, insert, {"w": one, "p": packet}, As(workspace=one)) == 1


# Batch 5.4 migration gate: the chain, the packet lock, the support wall, the prune holds, ai.fact.
