import hashlib
import hmac
import re
from dataclasses import dataclass

from starlette.datastructures import Headers

from cellscribe.modules.intake.hook.settings import KEY_ID_PATTERN, HookSettings

TIMESTAMP = re.compile(r"[0-9]{10}")
KEY_ID = re.compile(KEY_ID_PATTERN)
SIGNATURE = re.compile(r"v1=[0-9a-f]{64}")
WINDOW_SECONDS = 300
LIMITS = {"envelope_from": (0, 1024), "envelope_to": (3, 1024), "auth_results": (0, 8192)}
NAMES = {
    "timestamp": "cellscribe-timestamp",
    "key_id": "cellscribe-key-id",
    "envelope_from": "cellscribe-envelope-from",
    "envelope_to": "cellscribe-envelope-to",
    "auth_results": "cellscribe-auth-results",
    "signature": "cellscribe-signature",
}
UNUSED_SECRET = b"\x00" * 32


@dataclass(frozen=True)
class Signed:
    timestamp: str
    key_id: str
    envelope_from: str
    envelope_to: str
    auth_results: str
    signature: str


def read_signed(headers: Headers) -> Signed | None:
    found: dict[str, str] = {}
    for field_name, header in NAMES.items():
        values = headers.getlist(header)
        if len(values) != 1:
            return None
        found[field_name] = values[0]
    signed = Signed(**found)
    return signed if well_formed(signed) else None


def well_formed(signed: Signed) -> bool:
    for name, (low, high) in LIMITS.items():
        if not low <= len(getattr(signed, name)) <= high:
            return False
    return bool(
        TIMESTAMP.fullmatch(signed.timestamp)
        and KEY_ID.fullmatch(signed.key_id)
        and SIGNATURE.fullmatch(signed.signature)
    )


def signing_text(signed: Signed, body_hash: str) -> bytes:
    lines = (
        "v1",
        signed.timestamp,
        signed.key_id,
        signed.envelope_from,
        signed.envelope_to,
        signed.auth_results,
        body_hash,
    )
    return "\n".join(lines).encode()


def expected_signature(secret: bytes, signed: Signed, body_hash: str) -> str:
    return "v1=" + hmac.new(secret, signing_text(signed, body_hash), hashlib.sha256).hexdigest()


def is_valid(signed: Signed | None, body: bytes, settings: HookSettings, now: float) -> bool:
    if signed is None:
        return False
    secret = settings.secrets_by_id().get(signed.key_id)
    body_hash = hashlib.sha256(body).hexdigest()
    expected = expected_signature(secret or UNUSED_SECRET, signed, body_hash)
    matches = hmac.compare_digest(expected.encode(), signed.signature.encode())
    in_time = abs(now - int(signed.timestamp)) <= WINDOW_SECONDS
    return matches and secret is not None and in_time


# The hook's signature: the six signed headers, the seven-line text, the HMAC and the 300-second window.
