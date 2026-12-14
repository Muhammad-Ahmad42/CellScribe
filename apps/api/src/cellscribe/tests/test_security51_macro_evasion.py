import zipfile
from pathlib import Path

import pytest

from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import detect

CONTENT_TYPES = (
    '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    '<Override PartName="/xl/workbook.xml" '
    'ContentType="application/vnd.ms-excel.sheet.macroEnabl&#101;d.main+xml"/>'
    "</Types>"
)
RELS = (
    '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    '<Relationship Id="rId9" Target="data.bin" '
    'Type="http://schemas.microsoft.com/office/2006/relationships/vbaProject"/>'
    "</Relationships>"
)
OLE2 = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + b"\x00" * 64


def _workbook(path: Path) -> Path:
    with zipfile.ZipFile(path, "w") as archive:
        archive.writestr("[Content_Types].xml", CONTENT_TYPES)
        archive.writestr("xl/workbook.xml", "<workbook/>")
        archive.writestr("xl/_rels/workbook.xml.rels", RELS)
        archive.writestr("xl/data.bin", OLE2)
    return path


def test_security51_xlsx_with_renamed_vba_project_is_refused(tmp_path: Path) -> None:
    path = _workbook(tmp_path / "book.xlsx")
    with pytest.raises(FileRefusedError) as raised:
        detect(path)
    assert raised.value.why == "macros"


# Reproduces the macro check bypass: a VBA project stored as xl/data.bin with an entity-escaped content type.
