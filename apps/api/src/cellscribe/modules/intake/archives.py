import io
import lzma
import re
import zipfile
import zlib
from dataclasses import dataclass
from typing import Literal

from cellscribe.modules.intake.zip_structure import check_structure

RefusalVerdict = Literal["type_not_allowed", "archive_limits"]
NESTED_LIMIT_BYTES = 50_000_000
ZIP_HEADER = b"PK\x03\x04"
BARE_ENDS = (b"PK\x05\x06", b"PK\x07\x08")
METHODS = (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED)
DAMAGED = (
    zipfile.BadZipFile,
    zlib.error,
    lzma.LZMAError,
    OSError,
    EOFError,
    ValueError,
    RuntimeError,
    NotImplementedError,
    OverflowError,
)
_DRIVE = re.compile(r"^[A-Za-z]:")


class FileRefusedError(Exception):
    def __init__(self, verdict: RefusalVerdict, why: str) -> None:
        super().__init__(verdict, why)
        self.verdict = verdict
        self.why = why


@dataclass(frozen=True)
class ArchiveLimits:
    max_depth: int = 2
    max_files: int = 50
    max_ratio: int = 100


@dataclass
class Budget:
    limits: ArchiveLimits
    files: int = 0


def refuse(why: str) -> FileRefusedError:
    return FileRefusedError("archive_limits", why)


def check_member_name(name: str) -> None:
    parts = name.replace("\\", "/").split("/")
    if name.startswith(("/", "\\")) or _DRIVE.match(name) or ".." in parts or "\x00" in name:
        raise refuse("member_path")


def _check_member(info: zipfile.ZipInfo, limits: ArchiveLimits) -> None:
    check_member_name(info.filename)
    if info.compress_type not in METHODS:
        raise FileRefusedError("type_not_allowed", "damaged_archive")
    if info.flag_bits & 0x1:
        raise refuse("encrypted_member")
    if info.file_size > limits.max_ratio * max(info.compress_size, 1):
        raise refuse("member_ratio")


def _nested(archive: zipfile.ZipFile, info: zipfile.ZipInfo) -> bytes | None:
    if info.is_dir() or info.file_size < len(ZIP_HEADER):
        return None
    with archive.open(info) as member:
        head = member.read(len(ZIP_HEADER))
    if head in BARE_ENDS:
        raise refuse("nested_prefix")
    if head != ZIP_HEADER:
        return None
    if info.file_size > NESTED_LIMIT_BYTES:
        raise refuse("nested_size")
    return archive.read(info)


def _nested_structure(nested: zipfile.ZipFile) -> None:
    try:
        check_structure(nested)
    except zipfile.BadZipFile as error:
        raise refuse("nested_structure") from error


def _walk(archive: zipfile.ZipFile, budget: Budget, depth: int) -> None:
    if depth > budget.limits.max_depth:
        raise refuse("depth")
    infos = archive.infolist()
    budget.files += len(infos)
    if budget.files > budget.limits.max_files:
        raise refuse("files")
    packed = sum(info.compress_size for info in infos)
    if sum(info.file_size for info in infos) > budget.limits.max_ratio * max(packed, 1):
        raise refuse("ratio")
    for info in infos:
        _check_member(info, budget.limits)
        inner = _nested(archive, info)
        if inner is not None:
            with zipfile.ZipFile(io.BytesIO(inner)) as nested:
                _nested_structure(nested)
                _walk(nested, budget, depth + 1)


def check_archive(archive: zipfile.ZipFile, limits: ArchiveLimits | None = None) -> None:
    try:
        _walk(archive, Budget(limits or ArchiveLimits()), 1)
    except DAMAGED as error:
        raise FileRefusedError("type_not_allowed", "damaged_archive") from error


# ZIP limits: depth 2, 50 entries in all, unpacked ratio 100, no encrypted member, no absolute or '..' name.
