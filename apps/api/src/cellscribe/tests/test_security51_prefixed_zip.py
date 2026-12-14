import io
import struct
import zipfile
from pathlib import Path

import pytest

from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import detect

EMPTY_END = b"PK\x05\x06" + struct.pack("<HHHHIIH", 0, 0, 0, 0, 0, 0, 0)


def _zip(members: dict[str, bytes]) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_STORED) as archive:
        for name, data in members.items():
            archive.writestr(name, data)
    return buffer.getvalue()


def _workbook() -> bytes:
    return _zip({"[Content_Types].xml": b"<Types/>", "xl/workbook.xml": b"<w/>", "xl/e/t.bin": b"x"})


def test_security51_prefixed_top_level_archive_is_refused(tmp_path: Path) -> None:
    path = tmp_path / "book.xlsx"
    path.write_bytes(EMPTY_END + _workbook())
    assert zipfile.ZipFile(path).namelist()
    with pytest.raises(FileRefusedError):
        detect(path)


def test_security51_prefixed_nested_archive_counts_toward_limits(tmp_path: Path) -> None:
    inner = _zip({f"f{index}.txt": b"a" for index in range(200)})
    path = tmp_path / "outer.zip"
    path.write_bytes(_zip({"data.zip": EMPTY_END + inner}))
    with pytest.raises(FileRefusedError) as raised:
        detect(path)
    assert raised.value.verdict == "archive_limits"


# Shows that archives starting with an end record hide contents and escape the archive limits.
