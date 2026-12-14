from hashlib import sha256
from typing import TYPE_CHECKING, BinaryIO

from python_multipart.multipart import parse_options_header

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError

if TYPE_CHECKING:
    from python_multipart.multipart import MultipartCallbacks

MAX_LOAD_ID_BYTES = 64
MAX_PARTS = 2


def refused(pointer: str, detail: str) -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer=pointer, detail=detail)])


class Collector:
    def __init__(self) -> None:
        self.size = 0
        self.file_name = ""
        self.file_seen = False
        self.file_closed = False
        self.replaces = bytearray()
        self.replaces_seen = False
        self.parts = 0
        self.digest = sha256()
        self.pending: list[bytes] = []
        self._kind = ""
        self._headers: dict[bytes, bytes] = {}
        self._field = b""
        self._value = b""

    def callbacks(self) -> "MultipartCallbacks":
        return {
            "on_part_begin": self._begin,
            "on_header_field": self._header_field,
            "on_header_value": self._header_value,
            "on_header_end": self._header_end,
            "on_headers_finished": self._headers_finished,
            "on_part_data": self._data,
            "on_part_end": self._end,
        }

    def _begin(self) -> None:
        self._kind, self._headers, self._field, self._value = "", {}, b"", b""

    def _header_field(self, data: bytes, start: int, end: int) -> None:
        self._field += data[start:end]

    def _header_value(self, data: bytes, start: int, end: int) -> None:
        self._value += data[start:end]

    def _header_end(self) -> None:
        self._headers[self._field.lower()] = self._value
        self._field, self._value = b"", b""

    def _headers_finished(self) -> None:
        _, options = parse_options_header(self._headers.get(b"content-disposition"))
        name = options.get(b"name", b"").decode("utf-8", "replace")
        self.parts += 1
        if self.parts > MAX_PARTS:
            raise refused("/", "Send only a file and an optional load ID.")
        if name == "file":
            if self.file_seen:
                raise refused("/file", "Send one file in each request.")
            self.file_seen = True
            self.file_name = options.get(b"filename", b"").decode("utf-8", "replace")
        elif name != "replaces_load_id":
            raise refused("/", "Only file and replaces_load_id are accepted.")
        elif self.replaces_seen:
            raise refused("/replaces_load_id", "Send the load's ID once.")
        else:
            self.replaces_seen = True
        self._kind = name

    def _data(self, data: bytes, start: int, end: int) -> None:
        if self._kind == "file":
            piece = data[start:end]
            self.size += len(piece)
            self.pending.append(piece)
        else:
            self.replaces += data[start:end]
            if len(self.replaces) > MAX_LOAD_ID_BYTES:
                raise refused("/replaces_load_id", "Send the load's ID.")

    def _end(self) -> None:
        if self._kind == "file":
            self.file_closed = True

    def drain(self, handle: BinaryIO) -> None:
        for piece in self.pending:
            self.digest.update(piece)
            handle.write(piece)
        self.pending = []


# The multipart callbacks: one file part counted, hashed and written out, and the optional load ID.
