import hashlib
import json


def canonical_body(body: bytes, content_type: str | None) -> bytes:
    if not body:
        return b""
    if content_type is not None and content_type.split(";", 1)[0].strip().lower().endswith("json"):
        try:
            parsed = json.loads(body)
            return json.dumps(parsed, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()
        except (ValueError, RecursionError):
            return body
    return body


def request_hash(method: str, path: str, query: str, body: bytes, content_type: str | None) -> bytes:
    digest = hashlib.sha256()
    for part in (method.upper().encode(), path.encode(), query.encode(), canonical_body(body, content_type)):
        digest.update(len(part).to_bytes(8, "big"))
        digest.update(part)
    return digest.digest()


# The fingerprint a request key is matched with: SHA-256 of method, path, query and canonical body.
