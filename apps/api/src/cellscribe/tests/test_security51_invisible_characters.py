import pytest

from cellscribe.modules.intake.names import clean_file_name
from cellscribe.modules.intake.untrusted import escape_body, escape_line

POINTS = (0xE0049, 0xE007F, 0x00AD, 0x180E, 0x2028, 0x2029, 0xFE0F)


@pytest.mark.parametrize("point", POINTS)
def test_i1_line_escapes_invisible_format_characters(point: int) -> None:
    assert chr(point) not in escape_line(f"a{chr(point)}b", 100)


@pytest.mark.parametrize("point", POINTS)
def test_i1_body_escapes_invisible_format_characters(point: int) -> None:
    assert chr(point) not in escape_body(f"a{chr(point)}b", 100)


@pytest.mark.parametrize("point", POINTS)
def test_i1_file_name_drops_invisible_format_characters(point: int) -> None:
    assert clean_file_name(f"a{chr(point)}b.csv") == "ab.csv"


# Security 5.1: invisible Cf, Zl and Zp characters must not pass the escaping.
