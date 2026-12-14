from cellscribe.modules.intake.gate.sender import authentication_passes


def test_dmarc_pass_for_another_header_from_is_rejected() -> None:
    raw = "mx.example.net; dmarc=pass header.from=evil.com"
    assert authentication_passes(raw, "ceo@bank.com") is False


def test_two_dmarc_results_are_rejected() -> None:
    raw = "mx.example.net; dmarc=pass header.from=bank.com; dmarc=pass header.from=evil.com"
    assert authentication_passes(raw, "ceo@bank.com") is False


# Security 5.1: a DMARC pass must be for the From domain the gate trusts.
