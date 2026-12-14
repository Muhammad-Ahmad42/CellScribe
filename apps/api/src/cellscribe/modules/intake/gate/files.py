import asyncio
import hashlib
import tempfile
from collections.abc import AsyncIterator
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from uuid import UUID

from cellscribe.core.jobs.context import JobDeferredError
from cellscribe.integrations.scanner.verdicts import Scanner
from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import MEDIA_TYPES, Detected, detect
from cellscribe.modules.intake.effective_rules import EffectiveRule
from cellscribe.modules.intake.gate.members import MemberRule, check_members
from cellscribe.modules.intake.gate.message import Attachment
from cellscribe.modules.intake.names import clean_file_name
from cellscribe.modules.intake.untrusted import escape_line

SCAN_WAIT_SECONDS = 24 * 3600
OTHER_TYPE = "application/octet-stream"
CHUNK_BYTES = 256 * 1024


@dataclass(frozen=True)
class Placement:
    key: StorageKey
    number: int
    received: datetime


@dataclass(frozen=True)
class Checked:
    name: str
    media_type: str
    size_bytes: int
    sha256: bytes
    scan: str
    verdict: str
    threat_name: str | None
    object_key: str | None


async def _pieces(data: bytes) -> AsyncIterator[bytes]:
    for start in range(0, len(data), CHUNK_BYTES):
        yield data[start : start + CHUNK_BYTES]


def _rule_check(rules: tuple[EffectiveRule, ...]) -> MemberRule:
    by_type = {rule.media_type: rule for rule in rules}

    def check(found: Detected, size: int) -> str | None:
        rule = by_type[MEDIA_TYPES[found]]
        if not rule.allowed:
            return "type_not_allowed"
        return "too_large" if size > rule.max_bytes else None

    return check


def _inspect(data: bytes, rules: tuple[EffectiveRule, ...]) -> tuple[str, str]:
    check = _rule_check(rules)
    with tempfile.TemporaryDirectory(prefix="cellscribe-gate-") as folder:
        path = Path(folder) / "object"
        path.write_bytes(data)
        try:
            found = detect(path)
        except FileRefusedError as refused:
            return OTHER_TYPE, refused.verdict
        verdict = check(found, len(data))
        if verdict is None and found == "zip":
            cap = max(rule.max_bytes for rule in rules)
            verdict = check_members(path, check, cap)
        return MEDIA_TYPES[found], verdict or "allowed"


def _shown_name(raw: str, number: int) -> str:
    return escape_line(clean_file_name(raw) or f"attachment-{number}", 255)


def object_key(workspace: UUID, message: UUID, number: int) -> StorageKey:
    return workspace_key(workspace, "mail", str(message), f"attachment-{number}")


async def check_attachment(
    storage: Storage,
    scanner: Scanner,
    rules: tuple[EffectiveRule, ...],
    file: Attachment,
    placed: Placement,
) -> Checked:
    key, number, received = placed.key, placed.number, placed.received
    digest = hashlib.sha256(file.data).digest()
    await storage.put_stream(key, _pieces(file.data), overwrite=True)
    scan = await scanner.scan(storage.chunks(key))
    name = _shown_name(file.name, number)
    if scan.verdict == "infected":
        await storage.delete(key)
        return Checked(name, OTHER_TYPE, len(file.data), digest, "infected", "infected", scan.threat, None)
    if scan.verdict == "not_checked":
        age = (datetime.now(UTC) - received).total_seconds()
        if age < SCAN_WAIT_SECONDS:
            raise JobDeferredError(int(min(max(age / 4, 60), 900)))
        await storage.delete(key)
        return Checked(name, OTHER_TYPE, len(file.data), digest, "not_scanned", "not_checked", None, None)
    media, verdict = await asyncio.to_thread(_inspect, file.data, rules)
    return Checked(name, media, len(file.data), digest, "clean", verdict, None, key.value)


# One attachment through the gate: stored, scanned (down means wait, then hold), typed from content, sized.
