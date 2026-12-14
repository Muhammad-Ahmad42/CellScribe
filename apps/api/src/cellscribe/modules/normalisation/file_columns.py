import asyncio
import logging
from contextlib import closing
from pathlib import Path

from cellscribe.integrations.storage.interface import ObjectMissingError, Storage
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.modules.intake.service import MEDIA_TYPES, FileRefusedError, detect
from cellscribe.modules.normalisation.object_copy import ObjectTooLargeError, stored_copy
from cellscribe.modules.normalisation.packs import header_key
from cellscribe.modules.normalisation.reading import Limits, ReadingError, file_headers
from cellscribe.modules.normalisation.reading.source import records

logger = logging.getLogger("cellscribe.normalisation")
Columns = list[tuple[str, str | None]]


def _columns(path: Path, media_type: str) -> Columns:
    headers = file_headers(path, media_type)
    _, rows = records(path, media_type, Limits())
    found, example = False, None
    with closing(rows):
        for record in rows:
            cells = tuple(cell.strip() for cell in record)
            if not found:
                found = cells == headers
            elif any(cells):
                example = cells
                break
    seen: set[str] = set()
    columns: Columns = []
    for index, header in enumerate(headers):
        key = header_key(header)
        if not key or key in seen:
            continue
        seen.add(key)
        value = example[index] if example and index < len(example) and example[index] else None
        columns.append((header, value))
    return columns


async def media_type_of(path: Path) -> str | None:
    try:
        kind = await asyncio.to_thread(detect, path)
    except FileRefusedError:
        return None
    return MEDIA_TYPES[kind] if kind in ("csv", "xlsx") else None


async def last_file_columns(storage: Storage, object_key: str | None) -> Columns | None:
    if object_key is None:
        return None
    try:
        async with stored_copy(storage, StorageKey(object_key)) as path:
            media_type = await media_type_of(path)
            if media_type is None:
                return None
            return await asyncio.to_thread(_columns, path, media_type)
    except (ObjectMissingError, ObjectTooLargeError, ReadingError, OSError, UnicodeError):
        logger.info("the last file's columns could not be read")
        return None


# The header names and first example row of a source's last file, or None when it can't be read now.
