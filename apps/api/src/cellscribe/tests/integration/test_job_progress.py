import asyncio

import pytest

from cellscribe.core.jobs.context import JobContext
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import enqueue, kind_name, new_workspace, registry_with, work_once

pytestmark = pytest.mark.integration


async def two_steps(context: JobContext) -> None:
    await context.set_step("read_files")
    await context.set_step("check_rows")


def test_the_worker_raises_job_progress_on_claim_each_step_and_the_end(database: Database) -> None:
    workspace, kind = new_workspace(database), kind_name()
    job = enqueue(database, workspace, kind)
    assert asyncio.run(work_once(database, registry_with(kind, two_steps)))
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT type, resource_type, version, user_id FROM core.event_outbox "
            "WHERE workspace_id = %s AND resource_id = %s ORDER BY xact_id, id",
            (workspace, str(job)),
        ).fetchall()
    assert rows == [("job.progress", "job", None, None)] * 4


# The worker's job.progress events: one on claim, one per step and one at the end, in the job's workspace.
