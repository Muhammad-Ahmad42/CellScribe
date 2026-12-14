import io
import zipfile
from typing import Literal

from docx import Document
from pypdf import PdfReader

FileType = Literal["pdf", "docx", "text"]
MAX_PAGES = 500
MAX_ZIP_ENTRIES = 2000
MAX_UNPACKED_BYTES = 200 * 1024 * 1024
MAX_TEXT_CHARS = 2_000_000
ZIP_MAGIC = b"PK\x03\x04"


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


def read_pdf(data: bytes) -> str:
    reader = PdfReader(io.BytesIO(data))
    if reader.is_encrypted or len(reader.pages) > MAX_PAGES:
        raise UnreadableError("encrypted or too long")
    return "\n\n".join(page.extract_text() or "" for page in reader.pages)


def read_docx(data: bytes) -> str:
    document = Document(io.BytesIO(data))
    lines = [each.text for each in document.paragraphs]
    for table in document.tables:
        lines.extend(" | ".join(cell.text for cell in row.cells) for row in table.rows)
    return "\n\n".join(lines)


def read_text(data: bytes, kind: FileType) -> str:
    try:
        if kind == "pdf":
            found = read_pdf(data)
        elif kind == "docx":
            found = read_docx(data)
        else:
            found = data.decode("utf-8")
    except UnreadableError:
        raise
    except Exception as error:
        raise UnreadableError("could not be read") from error
    cleaned = found.replace("\x00", "")[:MAX_TEXT_CHARS].strip()
    if not cleaned:
        raise UnreadableError("holds no text")
    return cleaned


# Reads a document's text only: PDF by pypdf, Word by python-docx, plain text as UTF-8; no macros or links.
