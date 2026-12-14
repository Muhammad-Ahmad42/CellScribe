import time

import pytest

from cellscribe.modules.intake.gate.sender import authentication_passes
from cellscribe.modules.intake.masking import mask

FROM = "ops@operator.example"


@pytest.mark.parametrize(
    "results",
    [
        "mx; dmarc=fail; dmarc=pass header.from=operator.example",
        "mx; dmarc=pass; dmarc=fail",
        "mx; dmarc=fail (dmarc=pass)",
        "mx; dmarc=none; dkim=pass header.d=other.example",
        "mx; dkim=pass header.d=operator.example.evil.example",
        "mx; dkim=pass header.d=evil-operator.example",
        "mx; spf=softfail smtp.mailfrom=ops@operator.example",
        "mx; dkim=fail header.d=operator.example",
        "mx; spf=pass smtp.mailfrom=ops@other.example",
        "",
    ],
)
def test_gate_qa_authentication_that_must_fail(results: str) -> None:
    assert not authentication_passes(results, FROM)


def test_gate_qa_a_quoted_reason_cannot_smuggle_a_pass() -> None:
    reason = 'mx; dkim=fail reason="a; dkim=pass header.d=operator.example "'
    assert not authentication_passes(reason, FROM)
    mailfrom = 'mx; spf=fail smtp.mailfrom="x; dkim=pass header.d=operator.example "@evil.example'
    assert not authentication_passes(mailfrom, FROM)


def test_gate_qa_upper_case_results_and_from_are_read_the_same() -> None:
    assert authentication_passes("MX; DMARC=PASS HEADER.FROM=Operator.Example", "OPS@Operator.Example")


@pytest.mark.parametrize(
    "text",
    [
        "a" * 100_000,
        "a@" * 50_000,
        "a." * 50_000 + "@",
        "1 " * 50_000,
        "+" + "1 " * 50_000,
        "From: " * 20_000,
        "(" * 50_000,
        "a@b." * 25_000,
        "0" + "1-" * 50_000,
    ],
)
def test_gate_qa_masking_adversarial_inputs_run_fast(text: str) -> None:
    started = time.monotonic()
    mask(text)
    assert time.monotonic() - started < 2


def test_gate_qa_masking_many_header_names_runs_fast() -> None:
    names = tuple(f"N{n:04d}x" for n in range(8000))
    started = time.monotonic()
    mask("lorem ipsum dolor " * 5000, names)
    assert time.monotonic() - started < 3


def test_gate_qa_masking_leaves_no_address_phone_or_imsi() -> None:
    text = "Mail ops@operator.example, call +44 7700 900123, SIM 234150999999999, again 234150999999999."
    out = mask(text)
    assert "operator.example" not in out
    assert "7700" not in out
    assert "234150999999999" not in out


def test_gate_qa_masking_is_stable_when_applied_twice() -> None:
    once = mask("From: Chidi <c@x.example>\nCall 07700 900123")
    assert mask(once) == once


def test_gate_qa_regex_characters_in_names_are_taken_literally() -> None:
    assert mask("hello (Ops) a.b", ("(Ops)", "a.b")) == "hello [name] [name]"


# QA unit tests for the gate: authentication edge cases and masking cost.
