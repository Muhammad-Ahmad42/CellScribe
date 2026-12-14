import asyncio
from datetime import date
from typing import Any

import pytest
from pydantic import SecretStr

from cellscribe.integrations.mail.interface import Attachment, MailMessage, MailRefusedError, MailSendError
from cellscribe.integrations.mail.settings import MailSettings, load_mail_settings
from cellscribe.integrations.mail.smtp import SmtpSender
from cellscribe.modules.delivery.emails.render import render
from cellscribe.modules.delivery.reports.files import period_text
from cellscribe.modules.delivery.reports.manifest import manifest_hash
from cellscribe.modules.delivery.reports.pdf import render_pdf, row_total
from cellscribe.tests.fake_smtp import fake_smtp

MANIFEST: dict[str, Any] = {
    "version": 1,
    "counts": {"issues": 1, "critical": 1, "major": 0, "minor": 0},
    "sheets": [
        {
            "id": "issues-2026-12-12",
            "kind": "kpi",
            "title": "Issues 2026-12-12",
            "columns": [
                {"label": "#"},
                {"label": "Cell"},
                {"label": "Value"},
                {"label": "Impact"},
                {"label": "S"},
            ],
            "rows": [
                {
                    "id": "r1",
                    "issue_id": None,
                    "cells": {
                        "rank": {"type": "rank", "value": 1},
                        "cell": {"type": "cell", "name": "NR_0412_2", "sub": "PSCell change success"},
                        "value_vs_normal": {"value": 51.5, "normal": 74.5, "unit": "%"},
                        "impact": {"type": "count", "value": 4812, "noun": "failed"},
                        "severity": {"type": "severity", "value": "critical"},
                    },
                }
            ],
        }
    ],
}


def settings(port: int, security: str = "none") -> MailSettings:
    return MailSettings.model_validate(
        {
            "host": "127.0.0.1",
            "port": port,
            "security": security,
            "sender": "reports@example.com",
            "web_address": "https://app.example.test",
            "password": SecretStr("x"),
        }
    )


def message(**changes: Any) -> MailMessage:
    values: dict[str, Any] = {"to": "a@example.com", "subject": "Hello", "text": "Hi", "html": "<p>Hi</p>"}
    return MailMessage(**{**values, **changes})


def test_delivery_pdf_is_built_light_and_dark_and_its_hash_is_stable() -> None:
    for theme in ("light", "dark"):
        data = render_pdf("Daily KPI report", "2026-12-12", MANIFEST, theme)
        assert data.startswith(b"%PDF")
        assert len(data) > 1000
    assert row_total(MANIFEST) == 1
    assert manifest_hash(MANIFEST) == manifest_hash(dict(reversed(list(MANIFEST.items()))))


def test_delivery_period_text_names_one_day_or_a_range() -> None:
    one = {"period_start": date(2026, 12, 1), "period_end": date(2026, 12, 1)}
    many = {"period_start": date(2026, 12, 1), "period_end": date(2026, 12, 3)}
    assert period_text(one) == "2026-12-01"
    assert period_text(many) == "2026-12-01 to 2026-12-03"


def test_delivery_email_values_are_escaped_and_cleaned() -> None:
    made = render("M4", {"title": "<b>Daily</b>\x07", "attached": True, "link": "https://x.test/reports/1"})
    assert "&lt;b&gt;" in made.html
    assert "<b>Daily" not in made.html
    assert "\x07" not in made.text
    assert "attached" in made.text
    with pytest.raises(KeyError):
        render("M99", {})


def test_delivery_a_line_break_in_the_subject_or_address_is_refused() -> None:
    with pytest.raises(MailRefusedError):
        message(subject="Hi\r\nBcc: x@example.com").checked()
    with pytest.raises(MailRefusedError):
        message(to="a@example.com\nb@example.com").checked()


def test_delivery_plain_smtp_is_allowed_only_to_loopback() -> None:
    env = {
        "CELLSCRIBE_MAIL_HOST": "mail.example.com",
        "CELLSCRIBE_MAIL_PORT": "25",
        "CELLSCRIBE_MAIL_SECURITY": "none",
        "CELLSCRIBE_MAIL_FROM": "reports@example.com",
        "CELLSCRIBE_WEB_ADDRESS": "https://app.example.test",
    }
    with pytest.raises(ValueError, match="loopback"):
        load_mail_settings(env)
    assert load_mail_settings({**env, "CELLSCRIBE_MAIL_HOST": "127.0.0.1"}).port == 25


def test_delivery_smtp_sends_one_message_with_its_attachment() -> None:
    with fake_smtp() as server:
        sender = SmtpSender(settings(server.server_address[1]))
        sent = message(attachments=(Attachment("r.pdf", "application/pdf", b"%PDF-1"),))
        found = asyncio.run(sender.send(sent))
    assert found.startswith("<")
    assert len(server.messages) == 1
    data = server.messages[0]
    assert "Auto-Submitted: auto-generated" in data
    assert "Subject: Hello" in data
    assert "r.pdf" in data


def test_delivery_smtp_5xx_is_permanent_and_a_closed_port_is_transient() -> None:
    with fake_smtp("550 no such user") as server:
        with pytest.raises(MailSendError) as refused:
            asyncio.run(SmtpSender(settings(server.server_address[1])).send(message()))
        port = server.server_address[1]
    assert refused.value.permanent
    assert refused.value.code == "smtp_550"
    with pytest.raises(MailSendError) as lost:
        asyncio.run(SmtpSender(settings(port)).send(message()))
    assert not lost.value.permanent
    assert lost.value.code == "connection"


# Delivery's unit tests: the PDF, the manifest hash, email assembly, the mail refusals and the SMTP driver.
