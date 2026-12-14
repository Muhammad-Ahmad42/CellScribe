import pytest

from cellscribe.modules.intake.detect import MEDIA_TYPES
from cellscribe.modules.intake.effective_rules import EffectiveRule, default_rules
from cellscribe.modules.intake.gate.files import OTHER_TYPE, _inspect
from cellscribe.tests.intake_files import MACRO_TYPES, nested, workbook, zip_bytes

OLE2 = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + b"\x00" * 64
CSV = b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n"
XLSX = MEDIA_TYPES["xlsx"]


def rules(**changes: tuple[bool, int]) -> tuple[EffectiveRule, ...]:
    found = []
    for rule in default_rules():
        allowed, size = changes.get(rule.media_type.rsplit("/", 1)[-1], (rule.allowed, rule.max_bytes))
        found.append(EffectiveRule(rule.media_type, allowed, size))
    return tuple(found)


def test_a_csv_and_a_workbook_are_allowed_by_content() -> None:
    assert _inspect(CSV, default_rules()) == ("text/csv", "allowed")
    assert _inspect(workbook(), default_rules()) == (XLSX, "allowed")


def test_a_macro_workbook_ole2_and_a_wrong_type_behind_xlsx_are_refused() -> None:
    assert _inspect(workbook({"xl/vbaProject.bin": b"x"}), default_rules())[1] == "type_not_allowed"
    assert _inspect(workbook(types=MACRO_TYPES), default_rules())[1] == "type_not_allowed"
    assert _inspect(OLE2, default_rules()) == (OTHER_TYPE, "type_not_allowed")
    assert _inspect(b"MZ" + b"\x00" * 100, default_rules())[1] == "type_not_allowed"
    assert _inspect(b"%PDF-1.7\n", default_rules())[1] == "type_not_allowed"


def test_a_disallowed_type_and_an_oversize_file_are_refused() -> None:
    assert _inspect(CSV, rules(csv=(False, 25_000_000)))[1] == "type_not_allowed"
    assert _inspect(CSV, rules(csv=(True, 10)))[1] == "too_large"


def test_a_zip_with_good_members_is_allowed() -> None:
    data = zip_bytes({"a.csv": CSV, "week46.xlsx": workbook()})
    assert _inspect(data, default_rules()) == ("application/zip", "allowed")


def test_a_zip_bomb_and_a_path_traversal_are_archive_limits() -> None:
    bomb = zip_bytes({"zeros.csv": b"0" * 20_000_000})
    assert _inspect(bomb, default_rules())[1] == "archive_limits"
    assert _inspect(zip_bytes({"../evil.csv": CSV}), default_rules())[1] == "archive_limits"
    many = zip_bytes({f"{n}.csv": CSV for n in range(51)})
    assert _inspect(many, default_rules())[1] == "archive_limits"
    assert _inspect(nested(4), default_rules())[1] == "archive_limits"


def test_a_zip_member_of_a_refused_type_or_size_refuses_the_zip() -> None:
    assert _inspect(zip_bytes({"a.csv": CSV, "b.bin": OLE2}), default_rules())[1] == "type_not_allowed"
    assert _inspect(zip_bytes({"a.csv": CSV}), rules(csv=(True, 10)))[1] == "too_large"
    assert _inspect(zip_bytes({"a.csv": CSV}), rules(csv=(False, 25_000_000)))[1] == "type_not_allowed"


def test_a_damaged_zip_is_refused() -> None:
    broken = zip_bytes({"a.csv": CSV})[:-30]
    assert _inspect(broken, default_rules())[1] == "type_not_allowed"


@pytest.mark.parametrize("data", [b"", b"\x00\x01\x02"])
def test_empty_or_binary_content_is_not_a_table(data: bytes) -> None:
    assert _inspect(data, default_rules())[1] == "type_not_allowed"


# Unit tests for attachment inspection: types from content, rules, ZIP limits and members.
