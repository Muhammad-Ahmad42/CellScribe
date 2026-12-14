import zipfile
from pathlib import Path

import pytest

from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import detect

HEAD = '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
MACRO = "application/vnd.ms-excel.sheet.macroEnabled.main+xml"
VBA = "application/vnd.ms-office.vbaProject"
OLE2 = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + b"\x00" * 64


def _types(macro: str, vba_part: str) -> str:
    return (
        f'{HEAD}<Override PartName="/xl/workbook.xml" ContentType="{macro}"/>'
        f'<Override PartName="/{vba_part}" ContentType="{VBA}"/></Types>'
    )


def _book(path: Path, types: bytes) -> Path:
    with zipfile.ZipFile(path, "w") as archive:
        archive.writestr("[Content_Types].xml", types)
        archive.writestr("xl/workbook.xml", "<workbook/>")
        archive.writestr("xl/vbaData.bin", OLE2)
    return path


def _refused(path: Path) -> str:
    with pytest.raises(FileRefusedError) as raised:
        detect(path)
    return raised.value.why


def test_security51_utf16_content_types_with_macro_type_is_refused(tmp_path: Path) -> None:
    types = _types(MACRO, "xl/vbaData.bin").encode("utf-16")
    assert _refused(_book(tmp_path / "a.xlsx", types)) == "macros"


def test_security51_character_reference_macro_type_is_refused(tmp_path: Path) -> None:
    types = _types(MACRO.replace("E", "&#69;"), "xl/vbaData.bin").encode()
    assert _refused(_book(tmp_path / "b.xlsx", types)) == "macros"


def test_security51_vba_project_under_other_name_is_refused(tmp_path: Path) -> None:
    types = _types(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml", "xl/vbaData.bin"
    )
    assert _refused(_book(tmp_path / "c.xlsx", types.encode())) == "macros"


# Reproduces the macro check bypass through UTF-16, character references and renamed VBA parts.
