from __future__ import annotations

import base64
import binascii
import json
from datetime import UTC, datetime
from typing import Any

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from pydantic import ValidationError

from cellscribe.core.licence.models import LicencePayload, LicenceState, LicenceStatus


def canonical_bytes(payload: dict[str, Any]) -> bytes:
    return json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def _b64decode(value: str) -> bytes:
    padded = value + "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(padded.encode("ascii"))


def _invalid(reason: str) -> LicenceStatus:
    return LicenceStatus(state=LicenceState.INVALID, reason=reason)


def _public_key(public_key: str) -> Ed25519PublicKey | None:
    try:
        return Ed25519PublicKey.from_public_bytes(_b64decode(public_key.strip()))
    except (ValueError, binascii.Error):
        return None


def _signed_parts(raw: bytes) -> tuple[dict[str, Any], bytes] | None:
    try:
        document = json.loads(raw)
        payload = document["payload"]
        signature = _b64decode(document["signature"])
    except (ValueError, KeyError, TypeError, binascii.Error):
        return None
    if not isinstance(payload, dict):
        return None
    return payload, signature


def verify_licence(raw: bytes, public_key: str, now: datetime | None = None) -> LicenceStatus:
    key = _public_key(public_key)
    if key is None:
        return _invalid("The public key is not a valid Ed25519 key.")
    parts = _signed_parts(raw)
    if parts is None:
        return _invalid("The licence file is not a signed licence.")
    payload, signature = parts
    try:
        key.verify(signature, canonical_bytes(payload))
    except InvalidSignature:
        return _invalid("The signature does not match the licence.")
    try:
        parsed = LicencePayload.model_validate(payload)
    except ValidationError:
        return _invalid("The licence payload is malformed.")
    moment = now or datetime.now(UTC)
    state = LicenceState.EXPIRED if parsed.expires_at <= moment else LicenceState.VALID
    return LicenceStatus(
        state=state,
        reason="The licence has expired." if state is LicenceState.EXPIRED else None,
        licence_id=parsed.licence_id,
        customer=parsed.customer,
        issued_at=parsed.issued_at,
        expires_at=parsed.expires_at,
        limits=dict(parsed.limits),
        features=parsed.features,
    )


# Checks an Ed25519 signature over the canonical payload and returns the licence status, without raising.
