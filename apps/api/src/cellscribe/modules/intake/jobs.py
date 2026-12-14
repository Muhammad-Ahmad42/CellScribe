import logging
import secrets
from datetime import UTC, datetime
from uuid import UUID

from cellscribe.core.jobs.context import JobContext, JobDeferredError
from cellscribe.core.jobs.registry import JobKind
from cellscribe.integrations.scanner.verdicts import Scanner, ScanResult
from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.modules.intake import repository
from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import MEDIA_TYPES
from cellscribe.modules.intake.inspection import inspect_upload
from cellscribe.modules.intake.repository import FileRow, Settlement
from cellscribe.modules.intake.service import file_progress, file_subjects

logger = logging.getLogger("cellscribe.intake")

INGEST = "ingest"
LOAD = "load"
STORAGE_SERVICE = "storage"
SCANNER_SERVICE = "scanner"
SCAN_WAIT_SECONDS = 24 * 3600
MAX_SCAN_TIMEOUTS = 3
TIMED_OUT = "file.scan_timed_out"
STEPS = {"waiting_for_scan": "Scanning the file", "checking_file": "Checking the file"}


class BadPayloadError(ValueError):
    pass


def payload_file(context: JobContext) -> UUID:
    try:
        return UUID(str(context.payload.get("file_id")))
    except ValueError as error:
        raise BadPayloadError from error


def storage_of(context: JobContext) -> Storage:
    found = context.service(STORAGE_SERVICE)
    if not isinstance(found, Storage):
        raise LookupError(STORAGE_SERVICE)
    return found


def scanner_of(context: JobContext) -> Scanner:
    found = context.service(SCANNER_SERVICE)
    if not isinstance(found, Scanner):
        raise LookupError(SCANNER_SERVICE)
    return found


def backoff_seconds(age_seconds: float) -> int:
    return int(min(max(age_seconds / 4, 60), 900))


async def enter_step(context: JobContext, file_id: UUID, step: str) -> None:
    await context.set_step(step)
    async with context.transaction() as session:
        await repository.mark_checking(session, file_id)
        await file_progress(session, file_id)


async def settle(context: JobContext, row: FileRow, state: str, code: str, detail: dict[str, str]) -> str:
    trace = secrets.token_hex(16)
    async with context.transaction() as session:
        if await repository.settle(session, row.id, Settlement(state, code, trace)):
            await file_progress(session, row.id)
            await repository.audit(session, f"file.{state}", row.id, {**detail, "trace_id": trace})
    logger.warning("file %s of job %s is %s: %s, trace %s", row.id, context.id, state, code, trace)
    return trace


async def scan_timeouts(context: JobContext, row: FileRow) -> int:
    async with context.transaction() as session:
        await repository.audit(session, TIMED_OUT, row.id, {"reason": "timed_out"})
        return await repository.audit_count(session, TIMED_OUT, row.id)


async def scanner_down(context: JobContext, row: FileRow, result: ScanResult) -> None:
    age = (datetime.now(UTC) - row.received_at).total_seconds()
    if result.reason == "timed_out" and await scan_timeouts(context, row) >= MAX_SCAN_TIMEOUTS:
        await settle(context, row, "failed", "attempts_exhausted", {"reason": "scan_timed_out"})
        return
    if age >= SCAN_WAIT_SECONDS:
        await settle(context, row, "failed", "attempts_exhausted", {"reason": "scanner_unavailable"})
        return
    logger.warning("file %s waits for the scanner: %s", row.id, result.reason)
    raise JobDeferredError(backoff_seconds(age))


async def quarantine(context: JobContext, row: FileRow, key: StorageKey, result: ScanResult) -> None:
    await storage_of(context).delete(key)
    await settle(context, row, "infected", "malware_found", {"threat": result.threat or "unknown"})


async def hand_over(context: JobContext, row: FileRow, media_type: str) -> None:
    async with context.transaction() as session:
        job = await repository.enqueue(session, LOAD, {"file_id": str(row.id)}, f"{LOAD}:{row.id}")
        if await repository.hand_over(session, row.id, job, media_type):
            await file_progress(session, row.id)
            await repository.audit(session, "file.checked", row.id, {"media_type": media_type})


async def check(context: JobContext, row: FileRow, key: StorageKey) -> None:
    await enter_step(context, row.id, "checking_file")
    try:
        found = await inspect_upload(storage_of(context), key)
    except FileRefusedError as refused:
        await settle(context, row, "failed", refused.verdict, {"verdict": refused.verdict})
        return
    await hand_over(context, row, MEDIA_TYPES[found])


async def ingest(context: JobContext) -> None:
    file_id = payload_file(context)
    async with context.transaction() as session:
        row = await repository.file_by_id(session, file_id)
    if row is None or row.state not in ("received", "checking") or row.object_key is None:
        logger.info("job %s found file %s already settled or missing", context.id, file_id)
        return
    key = StorageKey(row.object_key)
    if key.workspace_id != context.workspace_id:
        raise BadPayloadError
    await enter_step(context, file_id, "waiting_for_scan")
    storage = storage_of(context)
    result = await scanner_of(context).scan(storage.chunks(key))
    if result.verdict == "not_checked":
        await scanner_down(context, row, result)
    elif result.verdict == "infected":
        await quarantine(context, row, key, result)
    else:
        await check(context, row, key)


KINDS = (JobKind(INGEST, "workspace", ingest, "Receive a file", steps=STEPS, subjects=file_subjects),)


# The ingest job: scan before anything reads the file (waits up to 24 h), then check its type and hand over.
