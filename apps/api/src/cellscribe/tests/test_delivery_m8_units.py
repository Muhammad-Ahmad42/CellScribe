from datetime import UTC, datetime, timedelta
from uuid import uuid4
from zoneinfo import ZoneInfo

from cellscribe.modules.analysis.service import WorstCell
from cellscribe.modules.delivery.emails.approval_view import Frame, view
from cellscribe.modules.delivery.emails.render import render
from cellscribe.modules.delivery.notifications.plans import plan_for
from cellscribe.modules.delivery.reports.scope import Scope, apply
from cellscribe.modules.workflow.audience import Waiting
from cellscribe.modules.workflow.subjects import NumberCheck, SubjectInfo

FRAME = Frame("ws-1", "North region", "https://app.example.test", ZoneInfo("Asia/Riyadh"), False)


def waiting(kind: str = "note", reason: str = "role_default") -> Waiting:
    info = SubjectInfo(
        "NR_0412_2 · PSCell change success fell to 51.5%",
        "NR_0412_2 · PSCell change",
        "hash",
        severity="critical",
        number_check=NumberCheck(3, 4, 1),
        detail="4,812 failed of 9,930 attempts",
        target_params={"issueId": "i-1", "changeId": "c-1"},
        why="Notes on critical issues: the assigned reviewer approves",
    )
    moment = datetime(2026, 11, 18, 3, 40, tzinfo=UTC)
    return Waiting(uuid4(), kind, uuid4(), moment, moment + timedelta(hours=24), info, frozenset(), reason)


def cell(rank: int, cell_id: int, kpi: str) -> WorstCell:
    return WorstCell(rank, cell_id, f"C{cell_id}", kpi, "%", "major", 50.0, 70.0, None, None)


def test_m8_single_form_links_to_the_item_and_shows_the_zone_and_why_line() -> None:
    made = render("M8", {**view([waiting()], FRAME), "link": "x"})
    assert made.subject.startswith("A note waits for your approval")
    assert "https://app.example.test/w/ws-1/issues/i-1" in made.text
    assert "Waiting since: 18 Nov 2026 · 06:40" in made.text
    assert "Times in Asia/Riyadh · UTC+03:00" in made.text
    assert "3 of 4 figures match · 1 figure held back" in made.text
    assert "You get this because your role approves notes in North region." in made.text
    assert "Review the note" in made.html


def test_m8_gathers_two_or_more_into_a_digest_that_opens_approvals() -> None:
    made = render("M8", {**view([waiting(), waiting("report")], FRAME), "link": "x"})
    assert made.subject == "2 items wait for your approval"
    assert "Open approvals" in made.text
    assert "https://app.example.test/w/ws-1/approvals" in made.text


def test_m8_reminder_leads_with_the_wait_and_a_list_change_names_the_admin_reason() -> None:
    reminded = Frame("ws-1", "North region", "https://app.example.test", ZoneInfo("UTC"), True)
    item = waiting("recipient_list_change", "workspace_admin")
    made = render("M8", {**view([item], reminded), "link": "x"})
    assert made.subject.startswith("Reminder:")
    assert "It has waited" in made.text
    assert "you're a workspace admin in North region" in made.text


def test_m8_caps_a_digest_at_twenty_items() -> None:
    made = view([waiting() for _ in range(23)], FRAME)
    digest = made["digest"]
    assert isinstance(digest, list)
    assert len(digest) == 20
    assert made["more"] == 3


def test_a_schedule_scope_keeps_its_cells_and_kpis_and_ranks_again() -> None:
    rows = [cell(1, 10, "Drops"), cell(2, 11, "Setup"), cell(3, 12, "Drops")]
    kept = apply(rows, Scope(frozenset({11, 12}), frozenset({"Drops"})))
    assert [(each.cell_id, each.rank) for each in kept] == [(12, 1)]
    assert len(apply(rows, Scope())) == 3


def test_notify_plans_for_the_kinds_of_other_modules() -> None:
    chain = plan_for({"kind": "admin_assigned", "user_id": "u-1"})
    over = plan_for({"event": "hand_over", "email_id": "e-1", "email_type": "alarm_notice"})
    failed = plan_for({"event": "reply_send_failed", "reply_id": "r", "email_type": "x", "attempts": 3})
    assert [(each.kind, each.audience) for each in (chain, over, failed) if each] == [
        ("admin_assigned", None),
        ("hand_over", None),
        ("reply_send_failed", None),
    ]
    assert over is not None
    assert over.resource == ("email", "e-1:alarm_notice")


# M8's words and digest, the schedule scope on issue rows, and the plans of the new notify payloads.
