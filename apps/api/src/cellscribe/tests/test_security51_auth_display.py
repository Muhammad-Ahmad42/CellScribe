from cellscribe.modules.intake.gate.sender import authentication_passes
from cellscribe.modules.intake.quarantine.checks import parse_auth

SIGNED = (
    "mx.example; spf=fail smtp.mailfrom=dmarc=pass@evil.example; "
    "dkim=none; dmarc=fail header.from=bank.example"
)


def test_gate_holds_spoofed_message() -> None:
    assert authentication_passes(SIGNED, "ceo@bank.example") is False


def test_displayed_results_do_not_pass_from_attacker_text() -> None:
    shown = parse_auth(SIGNED)
    assert shown is not None
    assert shown.dmarc != "pass"


# Reproduces F7 showing attacker-chosen smtp.mailfrom text as a passing DMARC result.
