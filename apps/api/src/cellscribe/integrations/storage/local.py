import asyncio
import os
import tempfile
from collections.abc import AsyncIterable, AsyncIterator
from pathlib import Path
from typing import BinaryIO

from cellscribe.integrations.storage.interface import ObjectExistsError, ObjectMissingError
from cellscribe.integrations.storage.keys import StorageKey

CHUNK_BYTES = 64 * 1024


class LocalStorage:
    def __init__(self, root: Path) -> None:
        if not root.is_absolute():
            raise ValueError("the storage root is an absolute path")
        self.root = root.resolve()

    def path_for(self, key: StorageKey) -> Path:
        found = (self.root / key.value).resolve()
        if not found.is_relative_to(self.root) or found == self.root:
            raise ValueError("a storage key resolved outside the storage root")
        return found

    def _open_part(self, key: StorageKey) -> tuple[Path, BinaryIO, Path]:
        target = self.path_for(key)
        target.parent.mkdir(parents=True, exist_ok=True)
        handle, temporary = tempfile.mkstemp(dir=target.parent, prefix=".part-")
        return target, os.fdopen(handle, "wb"), Path(temporary)

    def _settle(self, key: StorageKey, target: Path, temporary: Path, overwrite: bool) -> None:
        if overwrite:
            os.replace(temporary, target)
            return
        try:
            os.link(temporary, target)
        except FileExistsError as error:
            raise ObjectExistsError(key.value) from error

    def _write(self, key: StorageKey, data: bytes, overwrite: bool) -> None:
        target, stream, temporary = self._open_part(key)
        try:
            with stream:
                stream.write(data)
            self._settle(key, target, temporary, overwrite)
        finally:
            temporary.unlink(missing_ok=True)

    def _read(self, key: StorageKey) -> bytes:
        try:
            return self.path_for(key).read_bytes()
        except FileNotFoundError as error:
            raise ObjectMissingError(key.value) from error

    async def put(self, key: StorageKey, data: bytes, *, overwrite: bool = False) -> None:
        await asyncio.to_thread(self._write, key, data, overwrite)

    async def put_stream(
        self, key: StorageKey, chunks: AsyncIterable[bytes], *, overwrite: bool = False
    ) -> int:
        target, stream, temporary = await asyncio.to_thread(self._open_part, key)
        written = 0
        try:
            with stream:
                async for chunk in chunks:
                    await asyncio.to_thread(stream.write, chunk)
                    written += len(chunk)
            await asyncio.to_thread(self._settle, key, target, temporary, overwrite)
        finally:
            temporary.unlink(missing_ok=True)
        return written

    async def get(self, key: StorageKey) -> bytes:
        return await asyncio.to_thread(self._read, key)

    async def exists(self, key: StorageKey) -> bool:
        return await asyncio.to_thread(self.path_for(key).is_file)

    async def delete(self, key: StorageKey) -> None:
        await asyncio.to_thread(self.path_for(key).unlink, missing_ok=True)

    async def chunks(self, key: StorageKey) -> AsyncIterator[bytes]:
        path = self.path_for(key)
        try:
            stream = await asyncio.to_thread(path.open, "rb")
        except FileNotFoundError as error:
            raise ObjectMissingError(key.value) from error
        try:
            while chunk := await asyncio.to_thread(stream.read, CHUNK_BYTES):
                yield chunk
        finally:
            stream.close()


# The local-disk driver for development and tests: paths stay under the root, writes atomic, deletes quiet.
