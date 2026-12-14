import zipfile
from itertools import pairwise

END_RECORD = b"PK\x05\x06"
END_SIZE = 22
LOCAL_SIZE = 30
MAX_COMMENT = 65535


def _damaged(why: str) -> zipfile.BadZipFile:
    return zipfile.BadZipFile(why)


def _check_end_record(archive: zipfile.ZipFile) -> None:
    stream = archive.fp
    if stream is None:
        raise _damaged("closed")
    size = stream.seek(0, 2)
    start = max(0, size - END_SIZE - MAX_COMMENT)
    stream.seek(start)
    tail = stream.read()
    at = tail.rfind(END_RECORD)
    if at < 0 or len(tail) - at != END_SIZE + int.from_bytes(tail[at + 20 : at + 22], "little"):
        raise _damaged("end_record")


def _check_entries(infos: list[zipfile.ZipInfo]) -> None:
    if not infos:
        return
    offsets = [info.header_offset for info in infos]
    if offsets[0] != 0 or any(later <= earlier for earlier, later in pairwise(offsets)):
        raise _damaged("entry_order")
    for info, following in pairwise(infos):
        used = LOCAL_SIZE + len(info.filename.encode()) + info.compress_size
        if info.header_offset + used > following.header_offset:
            raise _damaged("entry_overlap")


def check_structure(archive: zipfile.ZipFile) -> None:
    _check_end_record(archive)
    _check_entries(archive.infolist())


# Strict ZIP layout: first entry at offset 0, ordered entries that do not overlap, the end record last.
