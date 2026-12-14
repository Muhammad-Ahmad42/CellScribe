from pathlib import Path
from uuid import UUID

import pytest

from cellscribe.modules.intake.gate.settings import GateSettings
from cellscribe.tests.integration.gate_tools import (
    GOOD_AUTH,
    Case,
    Sent,
    audit_detail,
    deliver,
    events_of,
    holds,
    jobs_named,
    mail,
    new_case,
    outcome,
)
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture
def case(database: Database, tmp_path: Path) -> Case:
    return new_case(database, tmp_path)


def reasons_of(case: Case, message: UUID) -> list[list[str]]:
    with case.database.admin() as admin:
        return holds(admin, message)


def test_an_allowed_authenticated_sender_passes_and_the_text_is_masked(case: Case) -> None:
    stored = deliver(case, mail().as_bytes())
    with case.database.admin() as admin:
        gate, subject, from_name, body, gated = outcome(admin, stored.message_id)
        assert (gate, subject, from_name, gated) == ("pass", "Week 46 KPIs", "Ops", True)
        assert isinstance(body, str)
        assert "[phone number]" in body
        assert "7700" not in body
        assert holds(admin, stored.message_id) == []
        assert jobs_named(admin, case.workspace, "agent") == [{"message_id": str(stored.message_id)}]
        assert jobs_named(admin, case.workspace, "notify") == []
        assert events_of(admin, case.workspace, stored.message_id) == 0
        assert [a for a, _ in audit_detail(admin, case.workspace, stored.message_id)] == ["email.passed"]
        thread = admin.execute(
            "SELECT subject FROM intake.mail_thread WHERE workspace_id = %s", (case.workspace,)
        )
        assert thread.fetchone() == ("Week 46 KPIs",)


def test_a_dmarc_failure_is_held_with_a_notice_an_event_and_an_audit_event(case: Case) -> None:
    sent = Sent(auth=GOOD_AUTH.replace("dmarc=pass", "dmarc=fail"))
    stored = deliver(case, mail().as_bytes(), sent)
    with case.database.admin() as admin:
        assert outcome(admin, stored.message_id)[0] == "quarantine"
        assert holds(admin, stored.message_id) == [["authentication_failed"]]
        hold = admin.execute(
            "SELECT id FROM intake.hold WHERE message_id = %s", (stored.message_id,)
        ).fetchone()
        assert jobs_named(admin, case.workspace, "notify") == [{"hold_id": str(hold[0])}] if hold else False
        assert jobs_named(admin, case.workspace, "agent") == []
        assert events_of(admin, case.workspace, stored.message_id) == 1
        action, detail = audit_detail(admin, case.workspace, stored.message_id)[0]
        assert action == "email.held"
        assert detail["reasons"] == ["authentication_failed"]


def test_empty_authentication_results_fail_closed(case: Case) -> None:
    stored = deliver(case, mail().as_bytes(), Sent(auth=""))
    assert reasons_of(case, stored.message_id) == [["authentication_failed"]]


def test_a_copied_display_name_on_another_address_is_held(case: Case) -> None:
    sender = '"ops@operator.example" <attacker@evil.example>'
    sent = Sent(from_addr="attacker@evil.example", auth="mx; dmarc=pass header.from=evil.example")
    stored = deliver(case, mail(sender).as_bytes(), sent)
    assert reasons_of(case, stored.message_id) == [["sender_not_allowed"]]


def test_a_look_alike_domain_is_held_and_the_exact_domain_passes(database: Database, tmp_path: Path) -> None:
    case = new_case(database, tmp_path, (("@operator.example", "domain"),))
    auth = "mx; dmarc=pass header.from=operator.example.evil.example"
    fake = Sent(from_addr="x@operator.example.evil.example", auth=auth)
    held = deliver(case, mail("x <x@operator.example.evil.example>").as_bytes(), fake)
    assert reasons_of(case, held.message_id) == [["sender_not_allowed"]]
    real = deliver(
        case, mail("Eng <eng@Operator.example>").as_bytes(), Sent(from_addr="eng@operator.example")
    )
    with case.database.admin() as admin:
        assert outcome(admin, real.message_id)[0] == "pass"


def test_a_differing_reply_to_is_recorded_and_not_held(case: Case) -> None:
    sent = Sent(headers={"reply_to": "someone@else.example"})
    stored = deliver(case, mail().as_bytes(), sent)
    with case.database.admin() as admin:
        assert outcome(admin, stored.message_id)[0] == "pass"
        assert audit_detail(admin, case.workspace, stored.message_id)[0][1]["reply_to_differs"] is True


def test_an_auto_reply_passes_and_is_recorded(case: Case) -> None:
    sent = Sent(headers={"auto_submitted": "auto-replied", "precedence": "bulk"})
    stored = deliver(case, mail().as_bytes(), sent)
    with case.database.admin() as admin:
        assert outcome(admin, stored.message_id)[0] == "pass"
        detail = audit_detail(admin, case.workspace, stored.message_id)[0][1]
        assert detail["auto_submitted"] is True
        assert detail["precedence"] is True


def test_an_authentication_results_header_inside_the_message_is_ignored(case: Case) -> None:
    raw = mail()
    raw["Authentication-Results"] = GOOD_AUTH
    stored = deliver(case, raw.as_bytes(), Sent(auth=""))
    assert reasons_of(case, stored.message_id) == [["authentication_failed"]]


def test_several_from_addresses_are_held_as_not_allowed(case: Case) -> None:
    stored = deliver(case, mail("a@x.example, b@y.example").as_bytes(), Sent(from_addr=""))
    with case.database.admin() as admin:
        assert holds(admin, stored.message_id) == [["sender_not_allowed", "authentication_failed"]]


def test_a_sender_over_the_limit_is_held_and_others_are_not(case: Case) -> None:
    limits = GateSettings(sender_limit=2, workspace_limit=100)
    results = [deliver(case, mail().as_bytes(), limits=limits) for _ in range(3)]
    with case.database.admin() as admin:
        assert [outcome(admin, found.message_id)[0] for found in results] == ["pass", "pass", "quarantine"]
        assert holds(admin, results[2].message_id) == [["sender_limit"]]


def test_a_workspace_over_its_limit_holds_the_overflow(case: Case) -> None:
    limits = GateSettings(sender_limit=50, workspace_limit=1)
    first, second = (deliver(case, mail().as_bytes(), limits=limits) for _ in range(2))
    with case.database.admin() as admin:
        assert outcome(admin, first.message_id)[0] == "pass"
        assert holds(admin, second.message_id) == [["workspace_limit"]]


# Gate tests for senders: allowlist, authentication, limits, reply-to and auto-replies.
