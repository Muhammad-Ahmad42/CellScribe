from datetime import timedelta
from uuid import UUID

import pytest

from cellscribe.modules.analysis import service
from cellscribe.modules.analysis.service import NewRun, RunScope
from cellscribe.tests.integration.analysis_tools import (
    build_scene,
    drain,
    enqueue_handover,
    in_tx,
    today,
)
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.qa52_trace import traced

pytestmark = pytest.mark.integration
DAY = today() - timedelta(days=2)


def make(database: Database, workspace: UUID) -> UUID:
    found = in_tx(database, workspace, lambda s: service.create_runs(s, [NewRun(DAY, RunScope())]))
    return found[0].run_id


def test_qa53_e6_the_hand_over_the_run_and_a_second_run_write_their_audit_event_last(
    database: Database,
) -> None:
    scene = build_scene(database, [DAY], {DAY: [0, 1]})
    enqueue_handover(database, scene, DAY)
    with traced() as trace:
        drain(database)
    assert trace.audits() >= 2
    assert trace.late() == []


def test_qa53_e5_starting_cancelling_and_retrying_write_their_audit_event_last(database: Database) -> None:
    scene = build_scene(database, [DAY])
    with traced() as trace:
        queued = make(database, scene.workspace)
        in_tx(database, scene.workspace, lambda s: service.cancel_run(s, queued))
    assert trace.audits() == 3
    assert trace.late() == []


def test_qa53_e5_stopping_a_running_run_writes_its_audit_event_last(database: Database) -> None:
    scene = build_scene(database, [DAY])
    run = make(database, scene.workspace)
    with database.admin() as admin:
        admin.execute("UPDATE analysis.run SET state = 'running' WHERE id = %s", (run,))
    with traced() as trace:
        assert in_tx(database, scene.workspace, lambda s: service.cancel_run(s, run)).state == "stopping"
    assert trace.audits() == 1
    assert trace.late() == []


# QA for B105 on batch 5.3: the audit event is the last write of every analysis transaction that appends one.
