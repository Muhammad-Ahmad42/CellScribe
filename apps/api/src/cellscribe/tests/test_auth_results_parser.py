import pytest

from cellscribe.modules.intake.auth_results import parse
from cellscribe.modules.intake.gate.sender import authentication_passes
from cellscribe.modules.intake.quarantine.checks import parse_auth

FROM = "ceo@bank.example"


def test_methods_and_properties_are_read() -> None:
    found = parse('mx; spf=pass smtp.mailfrom="a b"@x.example; dmarc=pass header.from=bank.example')
    assert found is not None
    assert [(item.method, item.verdict) for item in found] == [("spf", "pass"), ("dmarc", "pass")]
    assert found[0].properties["smtp.mailfrom"] == "a b@x.example"
    assert found[1].properties["header.from"] == "bank.example"


def test_nested_comments_are_skipped_whole() -> None:
    found = parse("mx; dmarc=fail (a (b; dmarc=pass) c; dmarc=pass) header.from=bank.example")
    assert found is not None
    assert [(item.method, item.verdict) for item in found] == [("dmarc", "fail")]


def test_escapes_in_comments_and_quotes_do_not_end_them() -> None:
    comment = parse(r"mx; dmarc=fail (a \) ; dmarc=pass) header.from=bank.example")
    assert comment is not None
    assert len(comment) == 1
    quoted = parse(r'mx; spf=fail smtp.mailfrom="a\";dmarc=pass"@x.example')
    assert quoted is not None
    assert [item.method for item in quoted] == ["spf"]


@pytest.mark.parametrize(
    "raw",
    ['mx; dmarc=pass header.from="bank.example', "mx; dmarc=pass (open", "mx; dmarc=pass) x", "mx; a\x01b"],
)
def test_unclosed_or_stray_parts_make_the_value_unusable(raw: str) -> None:
    assert parse(raw) is None
    assert not authentication_passes(raw, FROM)
    assert parse_auth(raw) is None


def test_a_dmarc_pass_needs_the_matching_header_from() -> None:
    assert authentication_passes("mx; dmarc=pass header.from=bank.example", FROM)
    assert not authentication_passes("mx; dmarc=pass", FROM)
    assert not authentication_passes("mx; dmarc=pass header.from=evil.example", FROM)


def test_the_screen_shows_the_dmarc_the_gate_would_accept() -> None:
    shown = parse_auth("mx; dmarc=pass header.from=evil.example", "bank.example")
    assert shown is not None
    assert shown.dmarc == "fail"
    same = parse_auth("mx; dmarc=pass header.from=bank.example", "bank.example")
    assert same is not None
    assert same.dmarc == "pass"


# Tests for the Authentication-Results reader: nesting, escapes, unclosed parts and DMARC alignment.
