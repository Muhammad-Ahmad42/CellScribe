import io
import zipfile
from collections.abc import Callable
from pathlib import Path

import pytest

from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import detect

BAD = "é" * 3


def _build(name: str, method: int, body: bytes) -> bytearray:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr(zipfile.ZipInfo(name), body, compress_type=method)
    return bytearray(buffer.getvalue())


def _payload_start(data: bytearray) -> int:
    name_len = int.from_bytes(data[26:28], "little")
    extra_len = int.from_bytes(data[28:30], "little")
    return 30 + name_len + extra_len


def _damaged_name() -> bytes:
    data = _build(BAD, zipfile.ZIP_STORED, b"x" * 20)
    return bytes(data).replace(BAD.encode(), b"\xff" * 6)


def _damaged_bzip2() -> bytes:
    data = _build("a.bin", zipfile.ZIP_BZIP2, b"x" * 2000)
    start = _payload_start(data)
    for offset in range(4, 14):
        data[start + offset] ^= 0xFF
    return bytes(data)


def _damaged_lzma() -> bytes:
    data = _build("a.bin", zipfile.ZIP_LZMA, b"x" * 2000)
    data[_payload_start(data) + 4] = 0xFF
    return bytes(data)


@pytest.mark.parametrize(
    "make", [_damaged_name, _damaged_bzip2, _damaged_lzma], ids=["bad_name", "bzip2", "lzma"]
)
def test_security51_damaged_zip_is_type_not_allowed(tmp_path: Path, make: Callable[[], bytes]) -> None:
    path = tmp_path / "upload.bin"
    path.write_bytes(make())
    with pytest.raises(FileRefusedError) as raised:
        detect(path)
    assert raised.value.args[0] == "type_not_allowed"


# Damaged ZIP probes (invalid name bytes, corrupt bzip2 and LZMA members) must be refused as type_not_allowed.
