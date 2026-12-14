from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database, version
from cellscribe.tests.integration.probe import forced

pytestmark = pytest.mark.integration

BEFORE = "p59_09"
HEAD = "p59_11"
CHECKS = {
    ("workflow.issue_state", "issue_state_state"): ("watching", "assigned"),
    ("workflow.change", "change_status"): ("planned", "cancelled"),
    ("workflow.verification", "verification_verdict"): ("not_enough_data", "pass"),
    ("field.visit", "visit_state"): ("not_assigned",),
    ("field.visit", "visit_kind"): ("complaint", "site"),
    ("field.test_result", "test_result_kind"): ("download", "web"),
    ("field.test_result", "test_result_reason"): ("signal_lost", "timed_out"),
    ("field.point", "point_kind"): ("planned", "marked"),
}
COLUMNS = {
    "workflow.change": {
        "planned_at",
        "done_at",
        "window_days",
        "ticket_ref",
        "target_kpi",
        "origin",
        "email_id",
    },
    "workflow.verification": {"version", "latest", "accepted_by", "accepted_at"},
    "field.visit": {"due_at", "kind", "reason", "test_plan_id", "tests", "where_kind", "route", "version"},
    "field.session": {
        "expected_samples",
        "expected_results",
        "upload_state",
        "phone_model",
        "battery_end_pct",
    },
    "field.sample": {"point_id", "cell_identity", "arfcn", "tac", "cqi", "timing_advance", "neighbours"},
    "field.test_result": {"point_id", "cycle", "value", "unit", "state", "stop_reason", "replaced_by"},
    "field.point": {"point_id", "visit_id", "session_id", "radius_m", "accuracy_m"},
}
GONE = {
    "workflow.change": {"applied_at", "window_before", "window_after"},
    "field.test_result": {"download_kbps", "upload_kbps", "latency_ms"},
}
DEFINITION = (
    "SELECT pg_get_constraintdef(k.oid) FROM pg_constraint k "
    "WHERE k.conrelid = %s::regclass AND k.conname = %s"
)
NAMES = "SELECT column_name FROM information_schema.columns WHERE table_schema || '.' || table_name = %s"


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database, "cellscribe_p5910_scratch") as name:
        yield name


def test_p59_10_checks_and_columns_follow_the_contract(database: Database, scratch: str) -> None:
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        for (table, name), words in CHECKS.items():
            row = admin.execute(DEFINITION, (table, name)).fetchone()
            assert row is not None, name
            assert all(f"'{word}'" in str(row[0]) for word in words), name
        for table, wanted in COLUMNS.items():
            found = {str(r[0]) for r in admin.execute(NAMES, (table,)).fetchall()}
            assert wanted <= found, table
        for table, removed in GONE.items():
            found = {str(r[0]) for r in admin.execute(NAMES, (table,)).fetchall()}
            assert not removed & found, table
        assert forced(admin, "field.point")


def test_p59_10_goes_down_to_p59_09_and_up_again(database: Database, scratch: str) -> None:
    migrate(database, HEAD, scratch)
    rollback(database, BEFORE, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == BEFORE
        assert admin.execute("SELECT to_regclass('field.point')").fetchone() == (None,)
        found = {str(r[0]) for r in admin.execute(NAMES, ("workflow.change",)).fetchall()}
        assert "applied_at" in found
        assert "done_at" not in found
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == HEAD


# Migration tests for p59_10 and p59_11: the corrected checks and columns, field.point, down and up again.
