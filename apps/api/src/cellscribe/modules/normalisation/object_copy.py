import asyncio
import tempfile
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey

COPY_LIMIT_BYTES = 50_000_000


class ObjectTooLargeError(Exception):
    pass


@asynccontextmanager
async def stored_copy(storage: Storage, key: StorageKey) -> AsyncIterator[Path]:
    with tempfile.TemporaryDirectory(prefix="cellscribe-norm-") as folder:
        path = Path(folder) / "object"
        written = 0
        with path.open("wb") as stream:
            async for chunk in storage.chunks(key):
                written += len(chunk)
                if written > COPY_LIMIT_BYTES:
                    raise ObjectTooLargeError
                await asyncio.to_thread(stream.write, chunk)
        yield path


# A stored object copied to a private temporary file for reading, capped at the upload limit.
