import asyncio
import tempfile
from pathlib import Path

from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import Detected, detect

UPLOAD_LIMIT_BYTES = 50_000_000
UPLOAD_TYPES: frozenset[Detected] = frozenset({"csv", "xlsx"})


async def _copy(storage: Storage, key: StorageKey, path: Path) -> None:
    written = 0
    with path.open("wb") as stream:
        async for chunk in storage.chunks(key):
            written += len(chunk)
            if written > UPLOAD_LIMIT_BYTES:
                raise FileRefusedError("type_not_allowed", "too_large")
            await asyncio.to_thread(stream.write, chunk)


async def inspect_upload(storage: Storage, key: StorageKey) -> Detected:
    with tempfile.TemporaryDirectory(prefix="cellscribe-intake-") as folder:
        path = Path(folder) / "object"
        await _copy(storage, key, path)
        found = await asyncio.to_thread(detect, path)
    if found not in UPLOAD_TYPES:
        raise FileRefusedError("type_not_allowed", found)
    return found


# The checking_file step: the object copied to a private temporary folder, its type read from content.
