from pathlib import Path

import pytest

from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.integrations.mail.interface import MailSendError
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.delivery_tools import Setup, analyse, drain, prepare, services
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration
ROW = "SELECT state, attempts, last_error FROM delivery.outbound WHERE workspace_id = %s"
DUE = "UPDATE core.job SET run_after = now() WHERE kind = 'send' AND workspace_id = %s AND done_at IS NULL"
CRASH = "UPDATE delivery.outbound SET state = 'sending' WHERE workspace_id = %s"
AUDITED = "SELECT detail->>'code' FROM audit.event WHERE workspace_id = %s AND action = 'outbound.failed'"


def make_due(database: Database, setup: Setup) -> None:
    with database.admin() as conn:
        conn.execute(DUE, (setup.scene.workspace,))


def test_a_temporary_failure_returns_the_row_to_queued_and_the_retry_sends_once(
    database: Database, tmp_path: Path
) -> None:
    setup = prepare(database)
    workspace = setup.scene.workspace
    analyse(database, setup, services(tmp_path, FakeSender(MailSendError("smtp_421", permanent=False))))
    assert one(database, ROW, (workspace,)) == [("queued", 1, "smtp_421")]
    sender = FakeSender()
    make_due(database, setup)
    drain(database, services(tmp_path, sender))
    assert [each.to for each in sender.sent] == [setup.address]
    assert one(database, ROW, (workspace,)) == [("sent", 2, None)]


def test_a_row_found_sending_is_never_sent_again_and_ends_interrupted(
    database: Database, tmp_path: Path
) -> None:
    setup = prepare(database)
    workspace = setup.scene.workspace
    analyse(database, setup, services(tmp_path, FakeSender(MailSendError("smtp_421", permanent=False))))
    with database.admin() as conn:
        conn.execute(CRASH, (workspace,))
    sender = FakeSender()
    make_due(database, setup)
    drain(database, services(tmp_path, sender))
    assert sender.sent == []
    assert one(database, ROW, (workspace,)) == [("failed", 1, "interrupted")]
    assert one(database, AUDITED, (workspace,)) == [("interrupted",)]
    report = one(database, "SELECT status FROM delivery.report WHERE workspace_id = %s", (workspace,))
    assert report == [("failed",)]


# At most once for delivery's send: a temporary failure goes back to queued, a sending row ends interrupted.
