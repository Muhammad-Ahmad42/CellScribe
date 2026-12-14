import tempfile
import zipfile
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

from cellscribe.modules.intake.archives import DAMAGED, FileRefusedError, check_member_name
from cellscribe.modules.intake.detect import Detected, detect

COPY_BYTES = 256 * 1024
TOTAL_LIMIT_BYTES = 1_000_000_000
MemberRule = Callable[[Detected, int], str | None]


@dataclass
class Spent:
    total: int = 0


def _extract(archive: zipfile.ZipFile, info: zipfile.ZipInfo, target: Path, cap: int, spent: Spent) -> int:
    written = 0
    with archive.open(info) as source, target.open("wb") as sink:
        while chunk := source.read(COPY_BYTES):
            written += len(chunk)
            spent.total += len(chunk)
            if written > cap:
                return written
            if spent.total > TOTAL_LIMIT_BYTES:
                raise FileRefusedError("archive_limits", "unpacked_total")
            sink.write(chunk)
    return written


def _walk(path: Path, folder: Path, rule: MemberRule, cap: int, spent: Spent) -> str | None:
    with zipfile.ZipFile(path) as archive:
        for number, info in enumerate(archive.infolist()):
            if info.is_dir():
                continue
            check_member_name(info.filename)
            target = folder / f"member-{number}-{spent.total}"
            size = _extract(archive, info, target, cap, spent)
            if size > cap:
                return "too_large"
            found = detect(target)
            verdict = rule(found, size)
            if verdict is None and found == "zip":
                verdict = _walk(target, folder, rule, cap, spent)
            if verdict is not None:
                return verdict
    return None


def check_members(path: Path, rule: MemberRule, cap: int) -> str | None:
    spent = Spent()
    try:
        with tempfile.TemporaryDirectory(prefix="cellscribe-gate-") as folder:
            return _walk(path, Path(folder), rule, cap, spent)
    except FileRefusedError as refused:
        return refused.verdict
    except DAMAGED:
        return "type_not_allowed"


# The members of an accepted ZIP: unpacked privately, typed from content, sized.
