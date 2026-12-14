import io
import subprocess
import sys
import zipfile
from pathlib import Path
from typing import Literal

from cellscribe.modules.knowledge.documents.limits import (
    CHILD_WALL_SECONDS,
    MAX_TEXT_CHARS,
    MAX_UNPACKED_BYTES,
    MAX_ZIP_ENTRIES,
)

FileType = Literal["pdf", "docx", "text"]
ZIP_MAGIC = b"PK\x03\x04"
CHILD = Path(__file__).with_name("read_child.py")
WALL_SECONDS = CHILD_WALL_SECONDS
CHILD_ENV = {"LANG": "C.UTF-8", "PYTHONIOENCODING": "utf-8"}
CHILD_REFUSALS = frozenset({"encrypted or too long", "too large when unpacked", "could not be read"})


class UnreadableError(Exception):
    pass


def detect_type(data: bytes) -> FileType | None:
    if data.startswith(b"%PDF-"):
        return "pdf"
    if data.startswith(ZIP_MAGIC):
        return "docx" if is_word_file(data) else None
    return "text" if is_plain_text(data) else None


def is_word_file(data: bytes) -> bool:
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            names = archive.namelist()
            unpacked = sum(each.file_size for each in archive.infolist())
    except (zipfile.BadZipFile, OSError):
        return False
    return len(names) <= MAX_ZIP_ENTRIES and unpacked <= MAX_UNPACKED_BYTES and "word/document.xml" in names


def is_plain_text(data: bytes) -> bool:
    if b"\x00" in data:
        return False
    try:
        data.decode("utf-8")
    except UnicodeDecodeError:
        return False
    return True


def run_child(data: bytes, kind: FileType) -> str:
    try:
        done = subprocess.run(  # noqa: S603
            [sys.executable, "-I", str(CHILD), kind],
            input=data,
            capture_output=True,
            timeout=WALL_SECONDS,
            check=False,
            env=CHILD_ENV,
        )
    except subprocess.TimeoutExpired as error:
        raise UnreadableError("took too long to read") from error
    if done.returncode != 0:
        said = done.stderr.decode("utf-8", "replace").strip()
        raise UnreadableError(said if said in CHILD_REFUSALS else "could not be read")
    return done.stdout.decode("utf-8", "replace")


def read_text(data: bytes, kind: FileType) -> str:
    try:
        found = data.decode("utf-8") if kind == "text" else run_child(data, kind)
    except UnicodeDecodeError as error:
        raise UnreadableError("could not be read") from error
    cleaned = found.replace("\x00", "")[:MAX_TEXT_CHARS].strip()
    if not cleaned:
        raise UnreadableError("holds no text")
    return cleaned


# Reads a document's text: PDF and Word in a limited child process, plain text as UTF-8; no macros or links.
