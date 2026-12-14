import re
from collections.abc import Mapping
from urllib.parse import quote

from cellscribe.integrations.storage.links import Purpose

DEFAULT_TYPE = "application/octet-stream"
CONTENT_TYPES: Mapping[str, str] = {
    "csv": "text/csv; charset=utf-8",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "pdf": "application/pdf",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "json": "application/json",
    "eml": "message/rfc822",
}
INLINE_TYPES = frozenset({"image/png", "image/jpeg", "application/pdf"})
_UNSAFE = re.compile(r"[^A-Za-z0-9._ -]")


def content_type(name: str) -> str:
    extension = name.rsplit(".", 1)[1].lower() if "." in name else ""
    return CONTENT_TYPES.get(extension, DEFAULT_TYPE)


def content_disposition(name: str, purpose: Purpose) -> str:
    inline = purpose == "inline" and content_type(name) in INLINE_TYPES
    fallback = _UNSAFE.sub("_", name)[:150] or "file"
    return f"{'inline' if inline else 'attachment'}; filename=\"{fallback}\"; filename*=UTF-8''{quote(name)}"


# Served files get a type from an allow-list and a quoted Content-Disposition; inline only for safe types.
