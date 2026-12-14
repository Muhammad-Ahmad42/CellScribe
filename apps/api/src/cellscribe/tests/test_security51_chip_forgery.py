from cellscribe.modules.intake.quarantine.checks import parse_auth

COMMENT = "mx.example; dmarc=fail (dmarc=pass) header.from=bank.example; spf=fail; dkim=none"
ENVELOPE = "mx.example; spf=fail smtp.mailfrom=dmarc=pass@evil.example; dkim=none; dmarc=fail"


def test_comment_text_cannot_turn_failed_dmarc_into_pass() -> None:
    shown = parse_auth(COMMENT)
    assert shown is not None
    assert shown.dmarc == "fail"


def test_envelope_sender_text_cannot_turn_failed_dmarc_into_pass() -> None:
    shown = parse_auth(ENVELOPE)
    assert shown is not None
    assert shown.dmarc == "fail"


# Reproduces F7 chips taking a pass from comments and property values.
