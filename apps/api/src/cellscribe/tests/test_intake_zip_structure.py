import io
import zipfile
from pathlib import Path

import pytest

from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import detect

TYPES = '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'
DOCTYPE = '<?xml version="1.0"?><!DOCTYPE Types [<!ENTITY a "b">]><Types/>'
RELS = (
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    '<Relationship Id="r1" Target="x.bin" '
    'Type="http://schemas.microsoft.com/office/2006/relationships/vbaProject"/>'
    "</Relationships>"
)


def _zip(members: dict[str, bytes], method: int = zipfile.ZIP_DEFLATED) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", method) as archive:
        for name, data in members.items():
            archive.writestr(name, data)
    return buffer.getvalue()


def _book(types: str, extra: dict[str, bytes] | None = None) -> dict[str, bytes]:
    return {"[Content_Types].xml": types.encode(), "xl/workbook.xml": b"<w/>", **(extra or {})}


def _write(tmp_path: Path, data: bytes) -> Path:
    path = tmp_path / "file.bin"
    path.write_bytes(data)
    return path


def test_plain_workbook_is_xlsx(tmp_path: Path) -> None:
    assert detect(_write(tmp_path, _zip(_book(TYPES)))) == "xlsx"


def test_doctype_in_content_types_is_refused(tmp_path: Path) -> None:
    with pytest.raises(FileRefusedError):
        detect(_write(tmp_path, _zip(_book(DOCTYPE))))


def test_vba_relationship_is_refused(tmp_path: Path) -> None:
    data = _zip(_book(TYPES, {"xl/_rels/workbook.xml.rels": RELS.encode()}))
    with pytest.raises(FileRefusedError) as raised:
        detect(_write(tmp_path, data))
    assert raised.value.why == "macros"


def test_data_before_first_entry_is_refused(tmp_path: Path) -> None:
    with pytest.raises(FileRefusedError):
        detect(_write(tmp_path, b"PK\x03\x04" + b"x" * 40 + _zip({"a.txt": b"a"})))


def test_trailing_bytes_after_end_record_are_refused(tmp_path: Path) -> None:
    with pytest.raises(FileRefusedError):
        detect(_write(tmp_path, _zip({"a.txt": b"a"}) + b"junk"))


def test_zip_with_unknown_method_is_refused(tmp_path: Path) -> None:
    with pytest.raises(FileRefusedError) as raised:
        detect(_write(tmp_path, _zip({"a.txt": b"a" * 500}, zipfile.ZIP_BZIP2)))
    assert raised.value.verdict == "type_not_allowed"


def test_plain_zip_is_zip(tmp_path: Path) -> None:
    assert detect(_write(tmp_path, _zip({"a.txt": b"a", "b.txt": b"b"}))) == "zip"


# Strict archive layout, XML content types and VBA relationship checks.
