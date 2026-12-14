import math
from datetime import date

import pytest

from cellscribe.modules.normalisation.reading.staged import BLANK, NIL, NOT_A_NUMBER, PRESENT, SLASH_ZERO
from cellscribe.modules.normalisation.reading.values import parse_day, parse_number, serial_to_date


@pytest.mark.parametrize(
    ("text", "why"),
    [("", BLANK), ("  ", BLANK), ("NIL", NIL), ("nil", NIL), ("/0", SLASH_ZERO), ("abc", NOT_A_NUMBER)],
)
def test_each_missing_kind_has_its_reason(text: str, why: int) -> None:
    number, found = parse_number(text)
    assert math.isnan(number)
    assert found == why


@pytest.mark.parametrize("text", ["nan", "inf", "-Infinity"])
def test_not_finite_text_is_text_in_a_number_column(text: str) -> None:
    assert parse_number(text)[1] == NOT_A_NUMBER


def test_a_real_zero_stays_zero() -> None:
    for text in ("0", "0.0", " 0 ", "0%"):
        assert parse_number(text) == (0.0, PRESENT)


def test_decimal_comma_and_thousands() -> None:
    assert parse_number("51,5", decimal_comma=True) == (51.5, PRESENT)
    assert parse_number("1,234.5") == (1234.5, PRESENT)
    assert parse_number("99.2%") == (99.2, PRESENT)


def test_excel_serials_in_the_1900_system() -> None:
    assert serial_to_date(1) == date(1900, 1, 1)
    assert serial_to_date(59) == date(1900, 2, 28)
    assert serial_to_date(60) is None
    assert serial_to_date(61) == date(1900, 3, 1)
    assert serial_to_date(46343) == date(2026, 11, 17)
    assert serial_to_date(46343.75) == date(2026, 11, 17)


def test_excel_serials_in_the_1904_system() -> None:
    assert serial_to_date(0.5, 1904) is None
    assert serial_to_date(1, 1904) == date(1904, 1, 2)
    assert serial_to_date(44881, 1904) == date(2026, 11, 17)
    assert serial_to_date(46343, 1904) != serial_to_date(46343, 1900)


def test_the_two_systems_differ_by_1462_days() -> None:
    first, second = serial_to_date(40000, 1900), serial_to_date(40000 - 1462, 1904)
    assert first == second


def test_serial_limits() -> None:
    assert serial_to_date(0) is None
    assert serial_to_date(2_958_466) is None
    assert serial_to_date(2_958_465) == date(9999, 12, 31)


@pytest.mark.parametrize(
    ("text", "formats", "expected"),
    [
        ("2026-11-17", (), date(2026, 11, 17)),
        ("2026-11-17 00:00:00", (), date(2026, 11, 17)),
        ("2026-11-17T06:00:00Z", (), date(2026, 11, 17)),
        ("20261117", (), date(2026, 11, 17)),
        ("46343", (), date(2026, 11, 17)),
        ("17/11/2026", ("%d/%m/%Y",), date(2026, 11, 17)),
        ("17-Nov-2026", ("%d/%m/%Y", "%d-%b-%Y"), date(2026, 11, 17)),
        ("17/11/2026", (), None),
        ("2026-13-45", (), None),
        ("", (), None),
        ("tomorrow", (), None),
        ("0", (), None),
    ],
)
def test_dates(text: str, formats: tuple[str, ...], expected: date | None) -> None:
    assert parse_day(text, formats) == expected


def test_a_serial_follows_the_chosen_system() -> None:
    assert parse_day("44881", system=1904) == date(2026, 11, 17)


# Unit tests for values and dates: missing kinds, a real zero, the 1900 and 1904 serials and text formats.
