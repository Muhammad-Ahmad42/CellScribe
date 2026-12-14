import xml.etree.ElementTree as ET
import zipfile

from cellscribe.modules.intake.archives import FileRefusedError

CONTENT_TYPES = "[Content_Types].xml"
PART_LIMIT = 1024 * 1024
BOMS = ((b"\xef\xbb\xbf", "utf-8"), (b"\xff\xfe", "utf-16"), (b"\xfe\xff", "utf-16"))
MACRO_MARKS = ("macroenabled", "vbaproject")


def _refuse(why: str) -> FileRefusedError:
    return FileRefusedError("type_not_allowed", why)


def _text(data: bytes) -> str:
    for bom, name in BOMS:
        if data.startswith(bom):
            return data.decode(name)
    if data.startswith(b"<\x00"):
        return data.decode("utf-16-le")
    if data.startswith(b"\x00<"):
        return data.decode("utf-16-be")
    return data.decode("utf-8")


def _parse(archive: zipfile.ZipFile, name: str) -> ET.Element:
    if archive.getinfo(name).file_size > PART_LIMIT:
        raise _refuse("content_types_size")
    data = archive.read(name)
    if "<!doctype" in _text(data).lower():
        raise _refuse("macros")
    parser = ET.XMLParser()  # noqa: S314
    try:
        parser.feed(data)
        return parser.close()
    except ET.ParseError as error:
        raise _refuse("damaged_archive") from error


def _marked(value: str | None) -> bool:
    return value is not None and any(mark in value.lower() for mark in MACRO_MARKS)


def check_macros(archive: zipfile.ZipFile) -> None:
    names = archive.namelist()
    if any(name.lower().endswith("vbaproject.bin") for name in names):
        raise _refuse("macros")
    for name in [CONTENT_TYPES, *(n for n in names if n.lower().endswith(".rels"))]:
        for element in _parse(archive, name).iter():
            if _marked(element.get("ContentType")) or _marked(element.get("Type")):
                raise _refuse("macros")


# The macro check: content types and relationships parsed as XML, any macro or VBA project mark refused.
