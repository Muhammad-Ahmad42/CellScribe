import json
from collections.abc import Mapping

from jwt import PyJWK
from jwt.exceptions import PyJWTError

ALLOWED_ALGORITHMS = frozenset({"RS256", "ES256"})
DEFAULT_ALGORITHMS: Mapping[tuple[str, str | None], str] = {("RSA", None): "RS256", ("EC", "P-256"): "ES256"}
MAX_KEYS = 20


class KeySetError(Exception):
    pass


def key_algorithm(entry: Mapping[str, object]) -> str | None:
    named = entry.get("alg")
    if isinstance(named, str):
        return named if named in ALLOWED_ALGORITHMS else None
    curve = entry.get("crv")
    return DEFAULT_ALGORITHMS.get((str(entry.get("kty")), curve if isinstance(curve, str) else None))


def signing_key(entry: object) -> tuple[str, PyJWK] | None:
    if not isinstance(entry, dict) or entry.get("use", "sig") != "sig":
        return None
    kid, algorithm = entry.get("kid"), key_algorithm(entry)
    if not isinstance(kid, str) or not kid or algorithm is None:
        return None
    try:
        return kid, PyJWK(entry, algorithm=algorithm)
    except (PyJWTError, ValueError, TypeError, KeyError):
        return None


def parse_key_set(body: bytes) -> dict[str, PyJWK]:
    try:
        document = json.loads(body)
    except (ValueError, RecursionError) as error:
        raise KeySetError("the key set is not JSON") from error
    entries = document.get("keys") if isinstance(document, dict) else None
    if not isinstance(entries, list):
        raise KeySetError("the key set has no keys list")
    keys: dict[str, PyJWK] = {}
    for entry in entries:
        found = signing_key(entry)
        if found is not None and len(keys) < MAX_KEYS:
            keys[found[0]] = found[1]
    if not keys:
        raise KeySetError("the key set holds no usable signing key")
    return keys


# Parses a JWKS document into signing keys: RS256 and ES256 only, each bound to its algorithm, at most 20.
