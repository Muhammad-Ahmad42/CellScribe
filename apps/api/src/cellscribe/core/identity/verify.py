from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any

import jwt
from jwt import PyJWK

from cellscribe.core.identity.claims import IdentityClaims, TokenRejectedError
from cellscribe.core.identity.key_cache import KeyCache
from cellscribe.core.identity.key_set import ALLOWED_ALGORITHMS
from cellscribe.core.identity.settings import IdentitySettings

MAX_TOKEN_BYTES = 8_192
ALLOWED_TYPES = frozenset({"jwt", "at+jwt"})
REQUIRED_CLAIMS = ["exp", "iat", "iss", "aud", "sub"]
PROVIDER_CLAIM = "identity_provider"


def header_text(header: Mapping[str, Any], name: str) -> str | None:
    value = header.get(name)
    if value is not None and not isinstance(value, str):
        raise TokenRejectedError(f"header {name} is not text")
    return value


def unverified_header(raw: str) -> dict[str, Any]:
    if len(raw) > MAX_TOKEN_BYTES or not raw.isascii() or raw.count(".") != 2:
        raise TokenRejectedError("malformed or oversize token")
    try:
        return jwt.get_unverified_header(raw)
    except (jwt.PyJWTError, ValueError, RecursionError) as error:
        raise TokenRejectedError("unreadable header") from error


def checked_header(raw: str) -> tuple[str, str]:
    header = unverified_header(raw)
    algorithm, kid, kind = (header_text(header, name) for name in ("alg", "kid", "typ"))
    if algorithm is None or algorithm not in ALLOWED_ALGORITHMS:
        raise TokenRejectedError(f"algorithm not allowed: {(algorithm or '')[:16]!r}")
    if not kid:
        raise TokenRejectedError("no key id")
    if kind is not None and kind.lower() not in ALLOWED_TYPES:
        raise TokenRejectedError("unexpected token type")
    if "crit" in header:
        raise TokenRejectedError("critical header present")
    return algorithm, kid


def text_claim(payload: Mapping[str, Any], name: str, *, required: bool) -> str | None:
    value = payload.get(name)
    if value is None and not required:
        return None
    if not isinstance(value, str) or not value:
        raise TokenRejectedError(f"claim {name} missing or not text")
    return value


def time_claim(payload: Mapping[str, Any], name: str) -> datetime | None:
    value = payload.get(name)
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, int | float):
        raise TokenRejectedError(f"claim {name} is not a time")
    try:
        return datetime.fromtimestamp(value, tz=UTC)
    except (OverflowError, OSError, ValueError) as error:
        raise TokenRejectedError(f"claim {name} is out of range") from error


def methods_claim(payload: Mapping[str, Any]) -> tuple[str, ...]:
    value = payload.get("amr", [])
    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
        raise TokenRejectedError("claim amr is not a list of text")
    return tuple(value)


def claims_from(payload: Mapping[str, Any], settings: IdentitySettings) -> IdentityClaims:
    client = text_claim(payload, "azp", required=True)
    if client not in settings.allowed_clients:
        raise TokenRejectedError("client not allowed")
    verified = payload.get("email_verified", False)
    for name in ("exp", "iat", "nbf"):
        time_claim(payload, name)
    return IdentityClaims(
        issuer=settings.issuer,
        subject=str(text_claim(payload, "sub", required=True)),
        client=str(client),
        email=str(text_claim(payload, "email", required=True)),
        email_verified=verified is True,
        name=text_claim(payload, "name", required=False),
        auth_time=time_claim(payload, "auth_time"),
        acr=text_claim(payload, "acr", required=False),
        amr=methods_claim(payload),
        identity_provider=text_claim(payload, PROVIDER_CLAIM, required=False),
        expires_at=time_claim(payload, "exp"),
    )


class TokenVerifier:
    def __init__(self, settings: IdentitySettings, keys: KeyCache) -> None:
        self.settings = settings
        self.keys = keys

    async def verify(self, raw: str) -> IdentityClaims:
        algorithm, kid = checked_header(raw)
        key = await self.keys.key_for(kid)
        if key is None:
            raise TokenRejectedError("unknown key id")
        if key.algorithm_name != algorithm:
            raise TokenRejectedError("algorithm does not match the key")
        return claims_from(self.decode(raw, key, algorithm), self.settings)

    def decode(self, raw: str, key: PyJWK, algorithm: str) -> dict[str, Any]:
        try:
            return jwt.decode(
                raw,
                key=key,
                algorithms=[algorithm],
                audience=self.settings.audience,
                issuer=self.settings.issuer,
                leeway=self.settings.leeway_seconds,
                options={"require": REQUIRED_CLAIMS},
            )
        except jwt.PyJWTError as error:
            raise TokenRejectedError(type(error).__name__) from error


# Verifies an access token: allowed algorithms, a cached key, issuer, audience, times, client and subject.
