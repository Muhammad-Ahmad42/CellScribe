import asyncio
from collections.abc import AsyncIterator
from pathlib import Path
from uuid import uuid4

import pytest

from cellscribe.integrations.storage.interface import ObjectExistsError, Storage
from cellscribe.integrations.storage.keys import platform_key, workspace_key
from cellscribe.integrations.storage.links import LinkSigner, SigningRefusedError
from cellscribe.integrations.storage.local import LocalStorage


async def parts(*chunks: bytes) -> AsyncIterator[bytes]:
    for chunk in chunks:
        yield chunk


def test_a_streamed_put_is_written_once_and_counted(tmp_path: Path) -> None:
    storage = LocalStorage(tmp_path)
    assert isinstance(storage, Storage)
    key = workspace_key(uuid4(), "files", "f.bin")
    assert asyncio.run(storage.put_stream(key, parts(b"ab", b"cd"))) == 4
    assert asyncio.run(storage.get(key)) == b"abcd"
    with pytest.raises(ObjectExistsError):
        asyncio.run(storage.put_stream(key, parts(b"x")))
    assert asyncio.run(storage.put_stream(key, parts(b"x"), overwrite=True)) == 1
    assert [path.name for path in storage.path_for(key).parent.iterdir()] == ["f.bin"]


def test_a_failed_stream_leaves_nothing_behind(tmp_path: Path) -> None:
    storage = LocalStorage(tmp_path)
    key = workspace_key(uuid4(), "files", "g.bin")

    async def broken() -> AsyncIterator[bytes]:
        yield b"part"
        raise OSError("connection dropped")

    with pytest.raises(OSError, match="dropped"):
        asyncio.run(storage.put_stream(key, broken()))
    assert list(storage.path_for(key).parent.iterdir()) == []


def test_delete_removes_an_object_and_a_missing_one_is_not_an_error(tmp_path: Path) -> None:
    storage = LocalStorage(tmp_path)
    key = workspace_key(uuid4(), "files", "h.bin")
    asyncio.run(storage.put(key, b"x"))
    asyncio.run(storage.delete(key))
    assert asyncio.run(storage.exists(key)) is False
    asyncio.run(storage.delete(key))


def test_the_signer_refuses_a_key_of_another_workspace() -> None:
    signer = LinkSigner(bytes(range(32)))
    mine, theirs = uuid4(), uuid4()
    key = workspace_key(mine, "files", "r.pdf")
    assert signer.sign(key, mine).key == key
    with pytest.raises(SigningRefusedError):
        signer.sign(key, theirs)
    with pytest.raises(SigningRefusedError):
        signer.sign(key, None)
    with pytest.raises(SigningRefusedError):
        signer.sign(platform_key("audit", "d.json"), mine)
    assert signer.sign(platform_key("audit", "d.json"), None).purpose == "download"


# Storage writes: the streamed put, write-once, quiet delete, and the signer's workspace guard (B127).
