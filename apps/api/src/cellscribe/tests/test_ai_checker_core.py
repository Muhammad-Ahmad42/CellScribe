from decimal import Decimal
from typing import Any

import pytest

from cellscribe.modules.ai.checker import (
    RESPONSE_JSON_SCHEMA,
    OutputRefusedError,
    accept_output,
    build_fallback,
    check_text,
    parse_response,
    refuse_reason,
    render_fact,
)
from cellscribe.modules.ai.checker.digits import normalise
from cellscribe.modules.ai.types import Fact, Packet

PACKET = Packet(
    facts=(
        Fact(key="drop", kind="kpi_value", value=Decimal("2.347"), unit="%", precision=2),
        Fact(key="cells", kind="count", value=Decimal("1234"), unit="", precision=0),
        Fact(key="rtt", kind="aggregate", value=Decimal("45.5"), unit="ms", precision=1),
        Fact(key="prb", kind="baseline", value=Decimal("98.7"), unit="%", precision=1),
    ),
    identifiers=("LTE-1800", "Cell 4471"),
    dates=("2026-12-14",),
)


def ok(text: str) -> bool:
    return check_text(text, PACKET).ok


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("\u0662\u066b\u0663\u0665\u066a", "2.35%"),
        ("\u06f1\u06f2\u06f3\u06f4", "1234"),
        ("\u0661\u066c\u0662\u0663\u0664", "1,234"),
        ("1234", "1234"),
    ],
)
def test_normalise(text: str, expected: str) -> None:
    assert normalise(text) == expected


@pytest.mark.parametrize(
    ("text", "good"),
    [
        ("Drop rate 2.35%", True),
        ("Drop rate 2.347%", True),
        ("Drop rate \u0662\u066b\u0663\u0665\u066a", True),
        ("Drop rate \u06f2\u066b\u06f3\u06f5\u066a", True),
        ("Drop rate 2.4%", False),
        ("Cells 1,234", True),
        ("Cells 1\u00a0234", True),
        ("Cells \u0661\u066c\u0662\u0663\u0664", True),
        ("Cells 1234", True),
        ("Cells 1,235", False),
        ("Round trip 45.5 ms", True),
        ("Round trip 45.50 ms", True),
        ("Round trip 45.5ms", True),
    ],
)
def test_digits_and_separators(text: str, good: bool) -> None:
    assert ok(text) is good


@pytest.mark.parametrize(
    ("text", "reason"),
    [
        ("Round trip 46 ms", "precision"),
        ("Round trip 45.5 s", "unit"),
        ("PRB use 98.7 ms", "unit"),
        ("Cells 1234%", "unit"),
        ("Load 99%", "precision"),
        ("Drop rate 2.3%", "precision"),
        ("Value 7", "no_fact"),
    ],
)
def test_units_and_precision(text: str, reason: str) -> None:
    result = check_text(text, PACKET)
    assert [m.reason for m in result.mismatches] == [reason]


def test_coarser_than_fact_is_precision_mismatch() -> None:
    packet = Packet(facts=(Fact(key="k", kind="kpi_value", value=Decimal("99.0"), unit="%", precision=1),))
    result = check_text("Rate 99%", packet)
    assert [m.reason for m in result.mismatches] == ["precision"]
    assert result.mismatches[0].fact_key == "k"


@pytest.mark.parametrize(
    ("text", "good"),
    [
        ("Band LTE-1800 on Cell 4471", True),
        ("Seen on 2026-12-14", True),
        ("Seen on 2026-12-15", False),
        ("5G and 4G cells", True),
        ("Cell 4472", False),
        ("1. First point", False),
        ("12) Second point", False),
        ("Name {cell_1} dropped", True),
    ],
)
def test_identifiers_and_dates(text: str, good: bool) -> None:
    assert ok(text) is good


DAYS = Packet(facts=(Fact(key="d", kind="count", value=Decimal("28"), unit="days", precision=0),))


@pytest.mark.parametrize(
    ("text", "good"),
    [
        ("Baseline of 28 days", True),
        ("Baseline of 28 day", True),
        ("Baseline of 28", False),
        ("Baseline of 27 days", False),
        ("Baseline of 28 users", False),
    ],
)
def test_count_units(text: str, good: bool) -> None:
    assert check_text(text, DAYS).ok is good


@pytest.mark.parametrize(
    "text",
    ["Rate at95%", "Rate is 77%", "Cell12 failed", "Rate ½", "Rate ⁹⁵%", "Rate 三", "Rate ⑧"],
)
def test_edits_count_stuck_and_foreign_numerals(text: str) -> None:
    assert check_text(text, PACKET).ok is False


def test_stuck_figure_that_matches_passes() -> None:
    assert ok("Drop rate at2.35%")


def test_held_figures_are_removed_and_listed() -> None:
    result = check_text("Drop 2.35% and also 77% of 1,234 cells.", PACKET, hold=True)
    assert result.held == ("77%",)
    assert result.matched == 2
    assert result.total == 3
    assert result.clean_text == "Drop 2.35% and also of 1,234 cells."


def test_no_hold_keeps_text() -> None:
    result = check_text("Drop 77%", PACKET)
    assert result.held == ()
    assert result.clean_text == "Drop 77%"


@pytest.mark.parametrize(
    ("text", "reason"),
    [
        ("see https://evil.example/x", "link"),
        ("see www.evil.com", "link"),
        ("see evil.com", "link"),
        ("[a](b)", "link"),
        ("<script>x</script>", "markup"),
        ("<b>x</b>", "markup"),
        ("&amp; x", "markup"),
        ("x" * 4001, "too_long"),
        ("plain text", None),
    ],
)
def test_refuse_reason(text: str, reason: str | None) -> None:
    assert refuse_reason(text) == reason


def fig(key: str) -> dict[str, str]:
    return {"kind": "figure", "fact_key": key}


def txt(text: str) -> dict[str, str]:
    return {"kind": "text", "text": text}


def test_accept_output_renders_from_facts() -> None:
    raw = {"segments": [txt("Drop rate is "), fig("drop"), txt(" on "), fig("cells"), txt(" cells.")]}
    text = accept_output(raw, PACKET)
    assert text == "Drop rate is 2.35% on 1234 cells."
    assert check_text(text, PACKET).ok


@pytest.mark.parametrize(
    ("raw", "code"),
    [
        ({"segments": [fig("nope")]}, "unknown_key"),
        ({"segments": [txt("a")], "extra": 1}, "unknown_key"),
        ({"segments": [{"kind": "text", "text": "a", "tool": "x"}]}, "unknown_key"),
        ({"segments": []}, "schema"),
        ({"segments": [{"kind": "figure", "text": "5"}]}, "schema"),
        ("not json", "schema"),
        ({"segments": [txt("go to https://x.io")]}, "link"),
        ({"segments": [txt("<img src=x>")]}, "markup"),
        ({"segments": [txt("a" * 2500), fig("drop"), txt("b" * 2500)]}, "too_long"),
    ],
)
def test_output_refusals(raw: dict[str, Any], code: str) -> None:
    with pytest.raises(OutputRefusedError) as info:
        parse_response(raw, PACKET) if code != "too_long" else accept_output(raw, PACKET)
    assert info.value.code == code


@pytest.mark.parametrize(
    "written",
    [
        "Drop is 9% now",
        "Drop is ninety percent",
        "Drop is Ninety-Five per cent",
        "about two hundred cells",
        "a million users",
        "at95% now",
        "1. First point",
        "Drop ½ now",
        "Drop ⁹⁵ now",
        "Drop ٩٥ now",
        "Drop ⑧ now",
        "Drop 三 now",
        "Drop Ⅲ now",
    ],
)
def test_loose_numbers_in_model_text_are_refused(written: str) -> None:
    with pytest.raises(OutputRefusedError) as info:
        parse_response({"segments": [txt(written)]}, PACKET)
    assert info.value.code == "number"


def test_allowed_identifiers_and_generations_stay_in_model_text() -> None:
    raw = {"segments": [txt("On Cell 4471 and LTE-1800 for 5G on 2026-12-14 the rate is "), fig("drop")]}
    assert accept_output(raw, PACKET).endswith("2.35%")


def test_schema_shape() -> None:
    items = RESPONSE_JSON_SCHEMA["properties"]["segments"]["items"]
    assert items["properties"]["kind"]["enum"] == ["text", "figure"]
    assert items["required"] == ["kind"]
    assert RESPONSE_JSON_SCHEMA["required"] == ["segments"]


def test_fallback_has_fixed_sentence_and_table() -> None:
    fb = build_fallback(PACKET)
    assert fb.text.startswith(fb.sentence)
    assert [r.key for r in fb.rows] == ["drop", "cells", "rtt", "prb"]
    assert render_fact(PACKET.facts[0]) == "2.35%"


# Table-driven tests of the number checker, the response schema, output refusals and the fallback.
