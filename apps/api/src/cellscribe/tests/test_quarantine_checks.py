from dataclasses import replace
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.intake.quarantine.actions import actions_for
from cellscribe.modules.intake.quarantine.checks import (
    build_checks,
    is_infected,
    parse_auth,
    results_pass,
    sender_authenticated,
)
from cellscribe.modules.intake.quarantine.repository import AttachmentRow, HoldRow
from cellscribe.modules.intake.quarantine.views import item_view, sender_of

PASSING = "mx; spf=pass smtp.mailfrom=a.example; dkim=pass; dmarc=pass header.from=a.example"
ADMIN = frozenset({Capability.QUARANTINE_READ, Capability.QUARANTINE_RELEASE, Capability.QUARANTINE_DELETE})
ALL = ADMIN | {Capability.AGENT_SETTINGS_MANAGE}


def hold(**changes: Any) -> HoldRow:
    base = HoldRow(
        hold_id=uuid4(),
        message_id=uuid4(),
        stage="gate",
        reason_codes=["sender_not_allowed"],
        held_at=datetime.now(UTC),
        released_by=None,
        released_at=None,
        from_addr="billing@a.example",
        from_name=None,
        subject="Statement",
        received_at=datetime.now(UTC),
        gate="quarantine",
        raw_key="k",
        auth_results=PASSING,
        body_masked="text",
        body_removed_at=None,
        attachment_count=0,
    )
    return replace(base, **changes)


def file(verdict: str | None = "allowed", scan: str = "clean") -> AttachmentRow:
    return AttachmentRow("a.csv", "text/csv", 10, scan, verdict, None, None)


def test_authentication_results_are_read_per_method() -> None:
    found = parse_auth(PASSING)
    assert found is not None
    assert (found.spf, found.dkim, found.dmarc) == ("pass", "pass", "pass")
    mixed = parse_auth("mx; dkim=fail; dkim=pass; spf=SoftFail")
    assert mixed is not None
    assert (mixed.spf, mixed.dkim, mixed.dmarc) == ("softfail", "pass", "none")
    assert parse_auth("") is None
    assert parse_auth(None) is None
    assert parse_auth("mx; nothing here") is None


def test_authentication_passes_by_dmarc_or_by_spf_or_dkim_without_a_policy() -> None:
    assert results_pass(parse_auth("dmarc=pass; spf=fail; dkim=fail"))
    assert results_pass(parse_auth("dmarc=none; spf=pass"))
    assert not results_pass(parse_auth("dmarc=fail; spf=pass; dkim=pass"))
    assert not results_pass(parse_auth("dmarc=none; spf=softfail; dkim=none"))
    assert not results_pass(None)


def test_the_checks_follow_the_reasons_and_the_files() -> None:
    row = hold(reason_codes=["authentication_failed", "too_large"], auth_results="dmarc=fail")
    checks = build_checks(row, [file("too_large")])
    assert checks.authentication.result == "failed"
    assert checks.attachments.result == "failed"
    assert checks.allowlist.result == "passed"
    assert checks.rate_limit.result == "passed"
    waiting = build_checks(hold(gate=None, auth_results=None), [file(None)])
    assert waiting.authentication.result == "not_checked"
    assert waiting.attachments.result == "not_checked"
    limited = build_checks(hold(reason_codes=["sender_limit"]), [])
    assert limited.rate_limit.result == "failed"
    assert limited.attachments.result == "passed"


def test_infection_comes_from_a_verdict_a_scan_or_the_reason() -> None:
    assert is_infected(hold(), [file("infected")])
    assert is_infected(hold(), [file("allowed", "infected")])
    assert is_infected(hold(reason_codes=["infected"]), [])
    assert not is_infected(hold(), [file()])


def test_only_an_authenticated_single_address_can_be_allowed() -> None:
    assert sender_authenticated(hold())
    assert not sender_authenticated(hold(from_addr=""))
    assert not sender_authenticated(hold(auth_results="dmarc=fail"))
    assert not sender_authenticated(hold(auth_results=""))
    assert not sender_authenticated(hold(reason_codes=["authentication_failed"]))


def test_actions_follow_capabilities_state_and_infection() -> None:
    allowed, withheld = actions_for(hold(), [], ALL, False)
    assert allowed == ["release", "delete", "allow_sender"]
    assert withheld == []
    allowed, withheld = actions_for(hold(), [file("infected")], ALL, True)
    assert allowed == ["delete"]
    assert [w.code for w in withheld] == ["infected_attachment"]
    allowed, withheld = actions_for(hold(auth_results="dmarc=fail"), [], ALL, False)
    assert allowed == ["release", "delete"]
    assert withheld[0].code == "sender_not_authenticated"
    allowed, withheld = actions_for(hold(), [], frozenset({Capability.QUARANTINE_READ}), False)
    assert allowed == []
    assert {w.code for w in withheld} == {"missing_capability"}
    assert actions_for(hold(released_at=datetime.now(UTC)), [], ALL, False) == ([], [])


def test_views_show_a_placeholder_for_a_missing_address_and_escape_names() -> None:
    assert sender_of(hold(from_addr="")).address == "[no single address]"
    shown = sender_of(hold(from_name="A" + chr(0x202E) + "B"))
    assert shown.display_name == "A[U+202E]B"
    item = item_view(hold(reason_codes=["infected", "infected", "too_large"]))
    assert item.reasons == ["infected", "too_large"]


# The quarantine rules without a database: authentication, checks, infection, trust and the actions offered.
