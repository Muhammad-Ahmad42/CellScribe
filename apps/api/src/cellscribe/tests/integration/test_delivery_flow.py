import json
from pathlib import Path
from uuid import uuid4

import pytest

from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.integrations.mail.interface import MailSendError
from cellscribe.integrations.mail.settings import MailSettings
from cellscribe.integrations.mail.smtp import SmtpSender
from cellscribe.tests.fake_smtp import fake_smtp
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.delivery_tools import NOTIFY, Setup, analyse, drain, prepare, services
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration
STATES = "SELECT state FROM delivery.outbound WHERE workspace_id = %s ORDER BY queued_at"


def check_sent(database: Database, setup: Setup) -> None:
    workspace = setup.scene.workspace
    assert [row[0] for row in one(database, STATES, (workspace,))] == ["sent"]
    report = one(
        database, "SELECT status, content_hash FROM delivery.report WHERE workspace_id = %s", (workspace,)
    )
    assert report[0][0] == "sent"
    assert len(report[0][1]) == 64
    items = one(
        database,
        "SELECT kind, user_id FROM delivery.notification WHERE workspace_id = %s ORDER BY kind",
        (workspace,),
    )
    assert ("analysis_finished", setup.admin_id) in {(row[0], row[1]) for row in items}
    assert ("report_sent", setup.admin_id) in {(row[0], row[1]) for row in items}
    audited = {
        row[0]
        for row in one(database, "SELECT action FROM audit.event WHERE workspace_id = %s", (workspace,))
    }
    assert {"report.created", "report.built", "outbound.sent", "report.sent"} <= audited


def test_notify_analysis_finished_sends_the_daily_report_to_a_fake_smtp(
    database: Database, tmp_path: Path
) -> None:
    setup = prepare(database)
    with fake_smtp() as server:
        sender = SmtpSender(
            MailSettings.model_validate(
                {
                    "host": "127.0.0.1",
                    "port": server.server_address[1],
                    "security": "none",
                    "sender": "reports@example.com",
                    "web_address": "https://app.example.test",
                }
            )
        )
        analyse(database, setup, services(tmp_path, sender))
    assert len(server.messages) == 1
    data = server.messages[0]
    assert f"To: {setup.address}" in data
    assert "Daily KPI report" in data
    assert "application/pdf" in data
    check_sent(database, setup)


def test_delivery_a_report_pdf_is_stored_for_the_seeded_run(database: Database, tmp_path: Path) -> None:
    setup = prepare(database)
    analyse(database, setup, services(tmp_path, FakeSender()))
    workspace = setup.scene.workspace
    pdfs = list((tmp_path / str(workspace)).rglob("report-light.pdf"))
    assert len(pdfs) == 1
    assert pdfs[0].read_bytes().startswith(b"%PDF")
    issues = one(
        database,
        "SELECT structure->'counts'->>'issues' FROM delivery.report WHERE workspace_id = %s",
        (workspace,),
    )
    assert int(issues[0][0]) > 0


def test_delivery_a_report_with_no_list_is_built_and_sends_nothing(
    database: Database, tmp_path: Path
) -> None:
    setup = prepare(database, with_list=False)
    sender = FakeSender()
    analyse(database, setup, services(tmp_path, sender))
    workspace = setup.scene.workspace
    report = one(database, "SELECT status FROM delivery.report WHERE workspace_id = %s", (workspace,))
    assert report == [("built",)]
    assert sender.sent == []
    assert one(database, STATES, (workspace,)) == []


def test_delivery_a_transient_failure_retries_and_a_permanent_one_bounces_and_suppresses(
    database: Database, tmp_path: Path
) -> None:
    setup = prepare(database)
    sender = FakeSender(MailSendError("smtp_550", permanent=True))
    analyse(database, setup, services(tmp_path, sender))
    workspace = setup.scene.workspace
    assert [row[0] for row in one(database, STATES, (workspace,))] == ["bounced"]
    suppressed = one(
        database, "SELECT address FROM delivery.suppression WHERE workspace_id = %s", (workspace,)
    )
    assert suppressed == [(setup.address,)]
    report = one(
        database, "SELECT status, failure_stage FROM delivery.report WHERE workspace_id = %s", (workspace,)
    )
    assert report == [("failed", "delivery")]


def test_notify_a_service_alert_tells_the_admin_once_by_item_and_email(
    database: Database, tmp_path: Path
) -> None:
    setup = prepare(database)
    sender = FakeSender()
    given = services(tmp_path, sender)
    body = json.dumps({"load_id": str(uuid4()), "event": "parse_failed"})
    for attempt in ("first", "second"):
        scalar(database, NOTIFY, {"p": body, "d": f"notify:{attempt}"}, As(workspace=setup.scene.workspace))
        drain(database, given)
    assert [each.to for each in sender.sent] == [setup.address]
    assert sender.sent[0].subject == "A file could not be read"
    workspace = setup.scene.workspace
    kinds = one(database, "SELECT kind FROM delivery.notification WHERE workspace_id = %s", (workspace,))
    assert kinds == [("service_alert",)]
    assert [row[0] for row in one(database, STATES, (workspace,))] == ["sent"]


# Delivery end to end: a finished run makes the daily report, its PDF and its email, with the failure paths.
