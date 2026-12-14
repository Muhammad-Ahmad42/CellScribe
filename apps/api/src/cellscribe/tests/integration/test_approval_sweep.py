import pytest

from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.approval_tools import approval_row, new_desk, note_state, pass_jobs
from cellscribe.tests.integration.calls import scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import SCHEDULER

pytestmark = pytest.mark.integration


def test_approval_sweep_reminds_once_expires_and_decides_the_note_as_expired(database: Database) -> None:
    desk = new_desk(database)
    ids = [
        row[0]
        for row in one(
            database, "SELECT id FROM workflow.approval WHERE workspace_id = %s", (desk.scene.workspace,)
        )
    ]
    assert len(ids) >= 2
    with database.admin() as admin:
        admin.execute(
            "UPDATE workflow.approval SET remind_at = now() - interval '1 minute' WHERE id = %s", (ids[0],)
        )
        admin.execute(
            "UPDATE workflow.approval SET expires_at = now() - interval '1 minute' WHERE id = %s", (ids[1],)
        )
    queued = scalar(database, "SELECT core.enqueue_due_approval_sweeps()", {}, SCHEDULER)
    assert isinstance(queued, int)
    assert queued >= 1
    pass_jobs(database)
    pass_jobs(database)
    assert approval_row(database, str(ids[1]))[0] == "expired"
    assert note_state(database, str(ids[1])) == "expired"
    assert approval_row(database, str(ids[0]))[0] == "pending"
    reminders = one(
        database,
        "SELECT count(*) FROM core.job WHERE kind = 'notify' AND dedupe_key LIKE %s",
        (f"%:approval_reminder:{ids[0]}",),
    )
    assert reminders[0][0] == 1
    stamped = one(database, "SELECT reminded_at IS NOT NULL FROM workflow.approval WHERE id = %s", (ids[0],))
    assert stamped[0][0] is True
    again = one(
        database,
        "SELECT count(*) FROM audit.event WHERE action = 'approval.expired' AND workspace_id = %s",
        (desk.scene.workspace,),
    )
    assert again[0][0] == 1


# The approval sweep: a due reminder goes once, an expired approval ends as expired and its note follows.
