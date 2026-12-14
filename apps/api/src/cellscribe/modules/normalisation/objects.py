import asyncio
import tempfile
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from cellscribe.core.jobs.context import JobContext
from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey

STORAGE_SERVICE = "storage"


class BadPayloadError(ValueError):
    pass


def storage_of(context: JobContext) -> Storage:
    found = context.service(STORAGE_SERVICE)
    if not isinstance(found, Storage):
        raise LookupError(STORAGE_SERVICE)
    return found


@asynccontextmanager
async def downloaded(context: JobContext, object_key: str | None) -> AsyncIterator[Path]:
    if object_key is None:
        raise LookupError("the file has no stored object")
    key = StorageKey(object_key)
    if key.workspace_id != context.workspace_id:
        raise BadPayloadError
    storage = storage_of(context)
    with tempfile.TemporaryDirectory(prefix="cellscribe-load-") as folder:
        path = Path(folder) / "file"
        with path.open("wb") as handle:
            async for piece in storage.chunks(key):
                await asyncio.to_thread(handle.write, piece)
        yield path


# Reads a stored object into a temporary file for parsing, after checking it belongs to the job's workspace.
