import hashlib
from uuid import UUID


def upload_hash(method: str, path: str, sha256: bytes, name: str, replaces_load_id: UUID | None) -> bytes:
    digest = hashlib.sha256()
    replaces = b"" if replaces_load_id is None else replaces_load_id.bytes
    for part in (method.upper().encode(), path.encode(), sha256, name.encode(), replaces):
        digest.update(len(part).to_bytes(8, "big"))
        digest.update(part)
    return digest.digest()


# The fingerprint of an upload: its content hash, cleaned name and replaced load, never the multipart bytes.
