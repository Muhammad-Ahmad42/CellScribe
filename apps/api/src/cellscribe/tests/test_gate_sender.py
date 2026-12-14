from cellscribe.modules.intake.gate.sender import (
    authentication_passes,
    domain_of,
    reply_to_differs,
    several_addresses,
)

FULL = (
    "mx.example.net; spf=pass smtp.mailfrom=ops@operator.example; "
    "dkim=pass header.d=operator.example; dmarc=pass header.from=operator.example"
)


def test_dmarc_pass_passes() -> None:
    assert authentication_passes("mx.example; dmarc=pass header.from=operator.example", "a@operator.example")
    assert authentication_passes(FULL, "a@operator.example")


def test_dmarc_failure_fails_even_when_spf_and_dkim_pass() -> None:
    results = FULL.replace("dmarc=pass", "dmarc=fail")
    assert not authentication_passes(results, "a@operator.example")


def test_without_a_dmarc_result_an_aligned_spf_or_dkim_pass_is_enough() -> None:
    assert authentication_passes("mx; spf=pass smtp.mailfrom=ops@operator.example", "a@operator.example")
    assert authentication_passes("mx; dkim=pass header.d=operator.example", "a@mail.operator.example")
    assert authentication_passes("mx; dmarc=none; dkim=pass header.d=operator.example", "a@operator.example")


def test_a_pass_for_another_domain_is_not_aligned() -> None:
    assert not authentication_passes("mx; dkim=pass header.d=evil.example", "a@operator.example")
    assert not authentication_passes("mx; spf=pass smtp.mailfrom=x@evil.example", "a@operator.example")
    assert not authentication_passes("mx; dkim=pass header.d=operator.example", "a@notoperator.example")


def test_empty_results_and_a_missing_from_fail() -> None:
    assert not authentication_passes("", "a@operator.example")
    assert not authentication_passes(FULL, "")
    assert not authentication_passes(
        "mx; spf=softfail smtp.mailfrom=a@operator.example", "a@operator.example"
    )


def test_a_comment_cannot_smuggle_a_pass() -> None:
    assert not authentication_passes(
        "mx; dkim=fail (dkim=pass header.d=operator.example)", "a@operator.example"
    )


def test_the_domain_is_after_the_last_at_sign_in_lower_case() -> None:
    assert domain_of("Odd@Name@Operator.Example") == "operator.example"
    assert domain_of("nobody") == ""


def test_several_addresses_or_none_are_refused() -> None:
    assert several_addresses("a@x.example, b@y.example")
    assert several_addresses("")
    assert not several_addresses('"Ops" <a@x.example>')


def test_a_reply_to_that_differs_is_noticed() -> None:
    assert reply_to_differs({"reply_to": "other@evil.example"}, "a@x.example")
    assert not reply_to_differs({"reply_to": "A@x.example"}, "a@x.example")
    assert not reply_to_differs({}, "a@x.example")


# Unit tests for the sender checks: signed authentication, domains and reply-to.
