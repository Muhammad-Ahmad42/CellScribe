import zipfile
from pathlib import Path

import pytest

from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import detect
from cellscribe.modules.intake.names import clean_file_name
from cellscribe.tests.intake_files import MACRO_TYPES, nested, workbook, write, zip_bytes

CSV = b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n"


def refused(path: Path) -> str:
    with pytest.raises(FileRefusedError) as caught:
        detect(path)
    return caught.value.verdict


def test_a_workbook_and_csv_in_each_allowed_encoding_are_read_from_content(tmp_path: Path) -> None:
    assert detect(write(tmp_path, workbook(), "renamed.csv")) == "xlsx"
    assert detect(write(tmp_path, CSV, "a.xlsx")) == "csv"
    assert detect(write(tmp_path, b"\xef\xbb\xbf" + CSV)) == "csv"
    assert detect(write(tmp_path, b"\xff\xfe" + CSV.decode().encode("utf-16-le"))) == "csv"
    assert detect(write(tmp_path, b"\xfe\xff" + CSV.decode().encode("utf-16-be"))) == "csv"


@pytest.mark.parametrize(
    "data",
    [
        b"%PDF-1.7\n%binary",
        b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + bytes(504),
        b"MZ\x90\x00" + bytes(60),
        b"\x7fELF\x02\x01\x01" + bytes(9),
        CSV.decode().encode("utf-16-le"),
        b"cell,kpi\n\x00\x01",
        b"cell,kpi\n\xff\xfe\xfa",
        b"\x89PNG\r\n\x1a\n",
    ],
    ids=["pdf", "ole2", "pe", "elf", "utf16-no-bom", "nul", "bad-utf8", "png"],
)
def test_a_wrong_type_behind_an_xlsx_name_is_refused(tmp_path: Path, data: bytes) -> None:
    assert refused(write(tmp_path, data)) == "type_not_allowed"


def test_a_macro_workbook_is_refused_by_its_parts_or_its_content_type(tmp_path: Path) -> None:
    with_project = workbook({"xl/vbaProject.bin": b"\x00macro"})
    assert refused(write(tmp_path, with_project, "a.xlsm")) == "type_not_allowed"
    assert refused(write(tmp_path, workbook(types=MACRO_TYPES), "b.xlsx")) == "type_not_allowed"


def test_a_plain_zip_is_a_zip_and_two_levels_are_allowed(tmp_path: Path) -> None:
    assert detect(write(tmp_path, nested(1), "a.zip")) == "zip"
    assert detect(write(tmp_path, nested(2), "b.zip")) == "zip"
    assert refused(write(tmp_path, nested(3), "c.zip")) == "archive_limits"


def test_a_zip_bomb_and_too_many_entries_are_refused(tmp_path: Path) -> None:
    bomb = zip_bytes({"zeros.csv": bytes(20 * 1024 * 1024)})
    assert refused(write(tmp_path, bomb, "bomb.xlsx")) == "archive_limits"
    many = zip_bytes({f"part-{n}.csv": b"x" for n in range(51)}, zipfile.ZIP_STORED)
    assert refused(write(tmp_path, many, "many.zip")) == "archive_limits"


@pytest.mark.parametrize("name", ["../evil.csv", "/etc/passwd", "a/../../b.csv", "C:/x.csv", "\\\\host\\x"])
def test_a_member_path_that_escapes_is_refused(tmp_path: Path, name: str) -> None:
    archive = zip_bytes({"ok.csv": b"x", name: b"y"}, zipfile.ZIP_STORED)
    assert refused(write(tmp_path, archive, "trav.zip")) == "archive_limits"


def test_a_damaged_zip_is_not_allowed(tmp_path: Path) -> None:
    assert refused(write(tmp_path, b"PK\x03\x04" + bytes(40))) == "type_not_allowed"


def test_file_names_are_cleaned_to_a_safe_base_name() -> None:
    assert clean_file_name("C:\\Users\\x\\KPI_18Nov.xlsx") == "KPI_18Nov.xlsx"
    assert clean_file_name("../../etc/KPI.csv") == "KPI.csv"
    assert clean_file_name("KPI\u202e_xslx.csv") == "KPI_xslx.csv"
    assert clean_file_name("a\u200bb\x00c\x1f.csv") == "abc.csv"
    assert clean_file_name("e\u0301t\u00e9.csv") == "\u00e9t\u00e9.csv"
    assert clean_file_name("..") is None
    assert clean_file_name("dir/") is None
    long = clean_file_name("x" * 300 + ".xlsx")
    assert long is not None
    assert len(long) == 255
    assert long.endswith(".xlsx")


# Types from content only (wrong type behind .xlsx, .xlsm, OLE2, PE, ELF, PDF), ZIP limits and file names.
