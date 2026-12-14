import asyncio
import contextlib
import socket
import struct
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from typing import Literal

Mode = Literal["scan", "garbled", "silent", "close"]
SHIFTED_TEST_STRING = b'Y6P"Q&ABQ\\5]Q[Y65)Q_*8DD*8~%FJDBS.TUBOEBSE.BOUJWJSVT.UFTU.GJMF"%I,I+'
STREAM_LIMIT = 60 * 1024 * 1024


def built_test_virus() -> bytes:
    return bytes(value - 1 for value in SHIFTED_TEST_STRING)


@dataclass
class FakeClamd:
    mode: Mode = "scan"
    received: list[bytes] = field(default_factory=list)
    port: int = 0

    async def _read_stream(self, reader: asyncio.StreamReader) -> bytes | None:
        data = bytearray()
        while True:
            size = struct.unpack(">I", await reader.readexactly(4))[0]
            if size == 0:
                return bytes(data)
            data += await reader.readexactly(size)
            if len(data) > STREAM_LIMIT:
                return None

    def _answer(self, data: bytes | None) -> bytes:
        if data is None:
            return b"INSTREAM size limit exceeded. ERROR\0"
        if self.mode == "garbled":
            return b"stream: something odd\0"
        if built_test_virus() in data:
            return b"stream: Eicar-Test-Signature FOUND\0"
        return b"stream: OK\0"

    async def handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        try:
            if self.mode == "close":
                return
            if await reader.readexactly(10) != b"zINSTREAM\0":
                return
            data = await self._read_stream(reader)
            self.received.append(data or b"")
            if self.mode == "silent":
                await asyncio.sleep(30)
                return
            writer.write(self._answer(data))
            await writer.drain()
        except (asyncio.IncompleteReadError, ConnectionError):
            return
        finally:
            writer.close()
            with contextlib.suppress(OSError):
                await writer.wait_closed()


@asynccontextmanager
async def running_clamd(mode: Mode = "scan") -> AsyncIterator[FakeClamd]:
    fake = FakeClamd(mode)
    server = await asyncio.start_server(fake.handle, "127.0.0.1", 0)
    fake.port = int(server.sockets[0].getsockname()[1])
    try:
        yield fake
    finally:
        server.close()
        with contextlib.suppress(asyncio.TimeoutError):
            await asyncio.wait_for(server.wait_closed(), 1)


def free_port() -> int:
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return int(probe.getsockname()[1])


# A fake clamd for tests: INSTREAM with clamd's framing; it flags the test virus, which it builds at run time.
