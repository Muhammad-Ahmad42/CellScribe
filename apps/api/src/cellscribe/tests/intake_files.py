import io
import zipfile
from pathlib import Path

CONTENT_TYPES = (
    b'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    b'<Override PartName="/xl/workbook.xml" '
    b'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>'
)
MACRO_TYPES = CONTENT_TYPES.replace(
    b"officedocument.spreadsheetml.sheet.main+xml", b"ms-excel.sheet.macroEnabled.main+xml"
)


def zip_bytes(members: dict[str, bytes], compression: int = zipfile.ZIP_DEFLATED) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression) as archive:
        for name, data in members.items():
            archive.writestr(name, data)
    return buffer.getvalue()


def workbook(extra: dict[str, bytes] | None = None, types: bytes = CONTENT_TYPES) -> bytes:
    members = {"[Content_Types].xml": types, "xl/workbook.xml": b"<workbook/>", **(extra or {})}
    return zip_bytes(members)


def nested(depth: int) -> bytes:
    inner = zip_bytes({"data.csv": b"cell,kpi\n"})
    for _ in range(depth - 1):
        inner = zip_bytes({"inner.zip": inner}, zipfile.ZIP_STORED)
    return inner


def write(folder: Path, data: bytes, name: str = "KPI_18Nov.xlsx") -> Path:
    path = folder / name
    path.write_bytes(data)
    return path


# Sample files for the intake tests, built at run time: workbooks, macro workbooks, nested and bomb archives.
