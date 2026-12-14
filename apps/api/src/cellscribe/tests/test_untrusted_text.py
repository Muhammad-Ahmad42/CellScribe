import pytest

from cellscribe.core.rate_limits import Rule, bucket
from cellscribe.modules.intake.untrusted import escape_body, escape_line

RLO, ZWSP, ALM, INVISIBLE_PLUS, BOM = chr(0x202E), chr(0x200B), chr(0x061C), chr(0x2064), chr(0xFEFF)


def test_bidi_and_zero_width_characters_become_visible_tokens() -> None:
    assert escape_line(f"pay{RLO}exe.csv", 100) == "pay[U+202E]exe.csv"
    found = escape_line(f"a{ZWSP}b{ALM}c{INVISIBLE_PLUS}d{BOM}e", 100)
    assert found == "a[U+200B]b[U+061C]c[U+2064]d[U+FEFF]e"


def test_controls_are_escaped_in_a_line_and_kept_as_breaks_in_a_body() -> None:
    assert escape_line("one\ttwo\nthree\x00\x85", 100) == "one[U+0009]two[U+000A]three[U+0000][U+0085]"
    assert escape_body("one\ttwo\r\nthree\rfour\x07", 100) == "one\ttwo\nthree\nfour[U+0007]"


def test_tag_and_separator_characters_become_five_digit_tokens() -> None:
    assert escape_line(f"a{chr(0xE0049)}b", 100) == "a[U+E0049]b"
    assert escape_body(f"a{chr(0x2028)}b\n", 100) == "a[U+2028]b\n"
    assert escape_line(f"a{chr(0xAD)}b", 100) == "a[U+00AD]b"


def test_ordinary_text_is_unchanged() -> None:
    text = "Résumé — KPI ✓ 東京 مرحبا"
    assert escape_line(text, 100) == text


def test_the_limit_counts_escaped_text_and_never_cuts_a_token() -> None:
    assert escape_line(f"ab{RLO}cd", 9) == "ab"
    assert escape_line(f"ab{RLO}cd", 10) == "ab[U+202E]"
    assert len(escape_body("x" * 30000, 20000)) == 20000


def test_a_rate_bucket_holds_a_hash_and_never_the_subject() -> None:
    rule = Rule("hook-recipient", 60, 60)
    found = bucket(rule, "reports@example.com")
    assert found.startswith("hook-recipient:")
    assert "example" not in found
    assert len(found.split(":")[1]) == 64


@pytest.mark.parametrize(
    ("scope", "limit", "window"), [("", 1, 60), ("a:b", 1, 60), ("s", 0, 60), ("s", 1, 0)]
)
def test_a_rate_rule_refuses_an_unsafe_shape(scope: str, limit: int, window: int) -> None:
    with pytest.raises(ValueError, match="rate rule"):
        Rule(scope, limit, window)


# The untrusted-text escaping of the quarantine views and the rate rule's shape and hashed bucket.
