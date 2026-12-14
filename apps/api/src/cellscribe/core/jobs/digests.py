import hashlib
import hmac
import json
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date, timedelta

from cellscribe.integrations.storage.interface import ObjectMissingError, Storage
from cellscribe.integrations.storage.keys import StorageKey, platform_key

LOOKBACK_DAYS = 35
Expected = tuple[int, bytes]


class DigestDamagedError(ValueError):
    pass


@dataclass(frozen=True)
class Digest:
    day: date
    sha256: str
    heads: Mapping[tuple[str, str], Expected]


def digest_key(day: date) -> StorageKey:
    return platform_key("audit-digests", f"{day.isoformat()}.json")


def canonical(value: object) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode()


def _head(chain: object, day: date) -> tuple[tuple[str, str], Expected]:
    if not isinstance(chain, dict):
        raise DigestDamagedError(day.isoformat())
    kind, scope, seq, value = (chain.get(name) for name in ("kind", "scope", "seq", "hash"))
    if not (isinstance(kind, str) and isinstance(scope, str) and isinstance(value, str)):
        raise DigestDamagedError(day.isoformat())
    if not isinstance(seq, int) or isinstance(seq, bool) or seq < 0:
        raise DigestDamagedError(day.isoformat())
    try:
        return (kind, scope), (seq, bytes.fromhex(value))
    except ValueError as error:
        raise DigestDamagedError(day.isoformat()) from error


def parse_digest(day: date, raw: bytes) -> Digest:
    try:
        document = json.loads(raw)
    except (ValueError, RecursionError) as error:
        raise DigestDamagedError(day.isoformat()) from error
    body = document.get("digest") if isinstance(document, dict) else None
    stated = document.get("sha256") if isinstance(document, dict) else None
    if not isinstance(body, dict) or not isinstance(stated, str):
        raise DigestDamagedError(day.isoformat())
    actual = hashlib.sha256(canonical(body)).hexdigest()
    if not hmac.compare_digest(actual.encode(), stated.encode()):
        raise DigestDamagedError(day.isoformat())
    chains = body.get("chains")
    if not isinstance(chains, list):
        raise DigestDamagedError(day.isoformat())
    return Digest(day, actual, dict(_head(chain, day) for chain in chains))


async def read_digest(storage: Storage, day: date) -> Digest | None:
    try:
        raw = await storage.get(digest_key(day))
    except ObjectMissingError:
        return None
    return parse_digest(day, raw)


async def latest_digest(storage: Storage, today: date) -> Digest | None:
    for back in range(LOOKBACK_DAYS):
        found = await read_digest(storage, today - timedelta(days=back))
        if found is not None:
            return found
    return None


async def earlier_digest_exists(storage: Storage, before: date) -> bool:
    for back in range(1, LOOKBACK_DAYS + 1):
        if await storage.exists(digest_key(before - timedelta(days=back))):
            return True
    return False


# The daily audit digest read back: key, canonical JSON, its own hash checked, each chain's seq and hash.
