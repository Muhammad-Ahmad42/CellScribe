import hashlib
import logging
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import text

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.digests import (
    DigestDamagedError,
    Expected,
    canonical,
    digest_key,
    earlier_digest_exists,
    latest_digest,
    read_digest,
)
from cellscribe.integrations.storage.interface import ObjectExistsError, Storage

logger = logging.getLogger("cellscribe.audit")

CHAINS = frozenset({"event", "org_event", "platform_event"})
STORAGE_SERVICE = "storage"
VERIFY = text(
    "SELECT checked, last_seq, broken_at, reason, head_seq "
    "FROM audit.verify_and_anchor(:kind, :scope, :seq, :hash)"
)
HEADS = text("SELECT kind, scope, seq, hash, at FROM audit.chain_heads()")


class BadPayloadError(ValueError):
    pass


def storage_of(context: JobContext) -> Storage:
    storage = context.service(STORAGE_SERVICE)
    if not isinstance(storage, Storage):
        raise LookupError(STORAGE_SERVICE)
    return storage


async def expected_head(storage: Storage, kind: str, scope: str) -> Expected | None:
    try:
        digest = await latest_digest(storage, datetime.now(UTC).date())
    except DigestDamagedError as error:
        logger.error("the audit digest for %s is damaged; %s %s is checked without it", error, kind, scope)
        return None
    if digest is None:
        logger.info("no audit digest yet; %s %s is checked against its own position", kind, scope)
        return None
    return digest.heads.get((kind, scope))


async def verify_chain(context: JobContext) -> None:
    kind, scope = context.payload.get("chain"), context.payload.get("scope")
    if kind not in CHAINS or not isinstance(scope, str):
        raise BadPayloadError
    expected = await expected_head(storage_of(context), str(kind), scope)
    seq, value = expected if expected is not None else (None, None)
    async with context.transaction() as session:
        row = (await session.execute(VERIFY, {"kind": kind, "scope": scope, "seq": seq, "hash": value})).one()
    if row.reason is not None:
        logger.error(
            "audit chain %s %s failed its check: %s at seq %s (head %s)",
            kind,
            scope,
            row.reason,
            row.broken_at,
            row.head_seq,
        )
        return
    logger.info("audit chain %s %s verified: %s rows, head %s", kind, scope, row.checked, row.head_seq)


async def _previous_hash(storage: Storage, day: date) -> str | None:
    previous = day - timedelta(days=1)
    try:
        found = await read_digest(storage, previous)
    except DigestDamagedError:
        logger.error("the audit digest for %s is damaged; the new digest does not link to it", previous)
        return None
    if found is None and await earlier_digest_exists(storage, previous):
        logger.error("the audit digest for %s is missing while earlier digests exist", previous)
    return found.sha256 if found is not None else None


async def write_digest(context: JobContext) -> None:
    storage = storage_of(context)
    async with context.transaction() as session:
        heads = (await session.execute(HEADS)).all()
    day = datetime.now(UTC).date()
    chains = [
        {"kind": h.kind, "scope": h.scope, "seq": h.seq, "hash": bytes(h.hash).hex(), "at": h.at.isoformat()}
        for h in heads
    ]
    body = {"version": 1, "day": day.isoformat(), "chains": chains}
    body["previous_sha256"] = await _previous_hash(storage, day)
    document = {"digest": body, "sha256": hashlib.sha256(canonical(body)).hexdigest()}
    try:
        await storage.put(digest_key(day), canonical(document))
    except ObjectExistsError:
        logger.info("the audit digest for %s already exists", day.isoformat())
        return
    logger.info(
        "audit digest for %s written: %s chains, %s", day.isoformat(), len(chains), document["sha256"]
    )


# Audit kinds: each chain checked against the last digest and its own position (B104), the daily digest.
