import codecs
import zipfile
from pathlib import Path
from typing import Literal

from cellscribe.modules.intake.archives import DAMAGED, ArchiveLimits, FileRefusedError, check_archive
from cellscribe.modules.intake.macros import check_macros
from cellscribe.modules.intake.zip_structure import check_structure

Detected = Literal["csv", "xlsx", "zip"]
REFUSED_HEADERS = (
    (b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1", "ole2"),
    (b"MZ", "pe"),
    (b"\x7fELF", "elf"),
    (b"%PDF-", "pdf"),
)
ZIP_HEADER = b"PK\x03\x04"
BARE_END = (b"PK\x05\x06", b"PK\x07\x08")
BOMS = ((b"\xef\xbb\xbf", "utf-8"), (b"\xff\xfe", "utf-16-le"), (b"\xfe\xff", "utf-16-be"))
CONTENT_TYPES = "[Content_Types].xml"
WORKBOOK = "xl/workbook.xml"
CHUNK_BYTES = 256 * 1024
MEDIA_TYPES = {
    "csv": "text/csv",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "zip": "application/zip",
}


def not_allowed(why: str) -> FileRefusedError:
    return FileRefusedError("type_not_allowed", why)


def _encoding(head: bytes) -> tuple[str, int]:
    for bom, name in BOMS:
        if head.startswith(bom):
            return name, len(bom)
    return "utf-8", 0


def is_text_table(path: Path) -> bool:
    with path.open("rb") as stream:
        encoding, skip = _encoding(stream.read(4))
        stream.seek(skip)
        decoder = codecs.getincrementaldecoder(encoding)("strict")
        try:
            while chunk := stream.read(CHUNK_BYTES):
                if "\x00" in decoder.decode(chunk):
                    return False
            return "\x00" not in decoder.decode(b"", final=True)
        except UnicodeDecodeError:
            return False


def _workbook_kind(archive: zipfile.ZipFile) -> Detected:
    names = set(archive.namelist())
    if CONTENT_TYPES not in names or WORKBOOK not in names:
        return "zip"
    check_macros(archive)
    return "xlsx"


def _zip_kind(path: Path, limits: ArchiveLimits | None) -> Detected:
    try:
        with zipfile.ZipFile(path) as archive:
            check_structure(archive)
            check_archive(archive, limits)
            return _workbook_kind(archive)
    except DAMAGED as error:
        raise not_allowed("damaged_archive") from error


def detect(path: Path, limits: ArchiveLimits | None = None) -> Detected:
    with path.open("rb") as stream:
        head = stream.read(8)
    for header, why in REFUSED_HEADERS:
        if head.startswith(header):
            raise not_allowed(why)
    if head.startswith(BARE_END):
        raise not_allowed("damaged_archive")
    if head.startswith(ZIP_HEADER):
        return _zip_kind(path, limits)
    if head and is_text_table(path):
        return "csv"
    raise not_allowed("unknown")


# File types from content only: CSV as UTF-8 or BOM-marked UTF-16 without NUL, XLSX without macros, or ZIP.
