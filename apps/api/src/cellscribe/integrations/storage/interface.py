from collections.abc import AsyncIterable, AsyncIterator
from typing import Protocol, runtime_checkable

from cellscribe.integrations.storage.keys import StorageKey


class ObjectExistsError(Exception):
    pass


class ObjectMissingError(Exception):
    pass


@runtime_checkable
class Storage(Protocol):
    async def put(self, key: StorageKey, data: bytes, *, overwrite: bool = False) -> None: ...

    async def put_stream(
        self, key: StorageKey, chunks: AsyncIterable[bytes], *, overwrite: bool = False
    ) -> int: ...

    async def get(self, key: StorageKey) -> bytes: ...

    async def exists(self, key: StorageKey) -> bool: ...

    def chunks(self, key: StorageKey) -> AsyncIterator[bytes]: ...

    async def delete(self, key: StorageKey) -> None: ...


# The storage interface: write once unless told to overwrite, stream in and out, read, check, delete.
