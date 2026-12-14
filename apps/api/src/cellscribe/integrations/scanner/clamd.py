import asyncio
import contextlib
import re
import struct
from collections.abc import AsyncIterable, Iterator

from cellscribe.integrations.scanner.verdicts import CLEAN, ScanResult, infected, not_checked

SCAN_LIMIT_BYTES = 50_000_000
CHUNK_BYTES = 64 * 1024
ANSWER_LIMIT = 1024
COMMAND = b"zINSTREAM\0"
END = struct.pack(">I", 0)
_FOUND = re.compile(r"^stream: (.{1,200}) FOUND$")


class TooLargeError(Exception):
    pass


def pieces(chunk: bytes) -> Iterator[bytes]:
    for start in range(0, len(chunk), CHUNK_BYTES):
        yield chunk[start : start + CHUNK_BYTES]


def read_answer(raw: bytes) -> ScanResult:
    answer = raw.rstrip(b"\0").decode("ascii", errors="replace").strip()
    if answer == "stream: OK":
        return CLEAN
    found = _FOUND.fullmatch(answer)
    if found is not None:
        return infected(found.group(1))
    return not_checked("unexpected_answer")


class ClamdScanner:
    def __init__(
        self, host: str, port: int, timeout_seconds: float, max_bytes: int = SCAN_LIMIT_BYTES
    ) -> None:
        self.host = host
        self.port = port
        self.timeout_seconds = timeout_seconds
        self.max_bytes = max_bytes

    async def _send(self, writer: asyncio.StreamWriter, chunks: AsyncIterable[bytes]) -> None:
        sent = 0
        writer.write(COMMAND)
        async for chunk in chunks:
            for piece in pieces(chunk):
                sent += len(piece)
                if sent > self.max_bytes:
                    raise TooLargeError
                writer.write(struct.pack(">I", len(piece)) + piece)
                await writer.drain()
        writer.write(END)
        await writer.drain()

    async def _exchange(self, chunks: AsyncIterable[bytes]) -> ScanResult:
        reader, writer = await asyncio.open_connection(self.host, self.port, limit=ANSWER_LIMIT)
        try:
            await self._send(writer, chunks)
            return read_answer(await reader.readuntil(b"\0"))
        finally:
            writer.close()
            with contextlib.suppress(OSError):
                await writer.wait_closed()

    async def scan(self, chunks: AsyncIterable[bytes]) -> ScanResult:
        try:
            return await asyncio.wait_for(self._exchange(chunks), self.timeout_seconds)
        except TooLargeError:
            return not_checked("too_large")
        except TimeoutError:
            return not_checked("timed_out")
        except (asyncio.IncompleteReadError, asyncio.LimitOverrunError):
            return not_checked("unexpected_answer")
        except OSError:
            return not_checked("unreachable")


# The ClamAV INSTREAM client: z-framed, chunked, capped and timed; only OK or FOUND is a verdict.
