from uuid import UUID, uuid4

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, run
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

FLAG = (
    "INSERT INTO core.feature_flag (id, scope, organisation_id, workspace_id, name, enabled) "
    "VALUES (%s, %s, %s, %s, %s, true)"
)
APPROVAL = (
    "INSERT INTO workflow.approval (id, workspace_id, subject_type, subject_id, content_hash) "
    "VALUES (:id, :w, 'note', :s, 'sha256:abc')"
)
CELL = (
    "INSERT INTO net.cell (workspace_id, site_id, name, rat, first_seen, last_seen) "
    "VALUES (:w, :site, :name, 'NR', current_date, current_date)"
)


def _organisation(database: Database) -> tuple[UUID, UUID, UUID]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        return org, seed.workspace(admin, org), seed.workspace(admin, org)


def test_flags_reach_only_the_callers_workspaces_and_organisations(database: Database) -> None:
    org, home, _ = _organisation(database)
    _, stranger_home, _ = _organisation(database)
    with database.admin() as admin:
        person = seed.user(admin)
        seed.member(admin, home, person)
        admin.execute(FLAG, (uuid7(), "workspace", None, home, "alarms"))
        admin.execute(FLAG, (uuid7(), "organisation", org, None, "single_sign_on"))
        admin.execute(FLAG, (uuid7(), "workspace", None, stranger_home, "ask"))
    flags = run(database, "SELECT name FROM core.me_flags() ORDER BY name", who=As(user=person))
    assert flags == [("alarms",), ("single_sign_on",)]
    assert run(database, "SELECT name FROM core.me_flags()") == []


def test_a_flag_names_exactly_one_scope(database: Database) -> None:
    org, home, _ = _organisation(database)
    with database.admin() as admin, pytest.raises(Exception, match="feature_flag_one_scope"):
        admin.execute(FLAG, (uuid7(), "workspace", org, home, "alarms"))


def test_one_pending_approval_per_subject_and_no_deletes(database: Database) -> None:
    _, home, _ = _organisation(database)
    who = As(workspace=home)
    subject = uuid4()
    assert run(database, APPROVAL, {"id": uuid7(), "w": home, "s": subject}, who) == 1
    assert refusal(run(database, APPROVAL, {"id": uuid7(), "w": home, "s": subject}, who)) == "23505"
    assert refusal(run(database, "DELETE FROM workflow.approval", who=who)) == "42501"
    decide = (
        "UPDATE workflow.approval SET status = 'decided', decision = 'approved' "
        "WHERE subject_id = :s AND status = 'pending'"
    )
    assert refusal(run(database, decide, {"s": subject}, who)) == "23514"


def test_a_row_cannot_point_at_another_workspaces_row(database: Database) -> None:
    _, home, elsewhere = _organisation(database)
    site = uuid7()
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO net.site (id, workspace_id, code) VALUES (%s, %s, 'S1')", (site, elsewhere)
        )
    params = {"w": home, "site": site, "name": f"NR_{uuid4().hex[:6]}"}
    assert refusal(run(database, CELL, params, As(workspace=home))) == "23503"
    assert run(database, CELL, {**params, "site": None}, As(workspace=home)) == 1


def test_an_issue_names_only_a_slot_its_workspace_defines(database: Database) -> None:
    _, home, _ = _organisation(database)
    run_id = uuid7()
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO analysis.run (id, workspace_id, kind, day, model_versions, state) "
            "VALUES (%s, %s, 'daily', current_date, '{}', 'running')",
            (run_id, home),
        )
        cell = admin.execute(
            "INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
            "VALUES (%s, 'NR_1', 'NR', current_date, current_date) RETURNING id",
            (home,),
        ).fetchone()
    issue = (
        "INSERT INTO analysis.issue (id, workspace_id, run_id, cell_id, slot, day, impact, rank, severity) "
        "VALUES (:id, :w, :r, :c, 17, current_date, 1, 1, 'major')"
    )
    params = {"id": uuid7(), "w": home, "r": run_id, "c": cell[0] if cell else None}
    assert refusal(run(database, issue, params, As(workspace=home))) == "23503"


# Rules of part 2a beyond isolation: flags per caller, one pending approval, links kept inside a workspace.
