import hashlib
import hmac
import re
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal
from urllib.parse import urlencode
from uuid import UUID

from cellscribe.integrations.storage.keys import StorageKey

LINK_SECONDS = 600
LINK_PATH = "/signed-files"
MIN_SECRET_BYTES = 32
Purpose = Literal["download", "inline"]
PURPOSES: tuple[Purpose, ...] = ("download", "inline")
_CONTEXT = b"cellscribe-signed-link-v1"
_EXPIRY = re.compile(r"[0-9]{1,12}")


class SigningRefusedError(PermissionError):
    pass


@dataclass(frozen=True)
class SignedLink:
    key: StorageKey
    expires: int
    purpose: Purpose
    signature: str

    def path(self) -> str:
        query = {
            "key": self.key.value,
            "expires": self.expires,
            "purpose": self.purpose,
            "sig": self.signature,
        }
        return f"{LINK_PATH}?{urlencode(query)}"


class LinkSigner:
    def __init__(self, secret: bytes, clock: Callable[[], float] = time.time) -> None:
        if len(secret) < MIN_SECRET_BYTES:
            raise ValueError("the link signing key needs at least 32 bytes")
        self._secret = secret
        self._clock = clock

    def _mac(self, key: str, expires: int, purpose: str) -> str:
        message = b"\n".join([_CONTEXT, purpose.encode(), key.encode(), str(expires).encode()])
        return hmac.new(self._secret, message, hashlib.sha256).hexdigest()

    def sign(self, key: StorageKey, caller: UUID | None, purpose: Purpose = "download") -> SignedLink:
        if key.workspace_id != caller:
            raise SigningRefusedError("a link is signed only for a key of the caller's own workspace")
        expires = int(self._clock()) + LINK_SECONDS
        return SignedLink(key, expires, purpose, self._mac(key.value, expires, purpose))

    def verify(self, key: str, expires: str, purpose: str, signature: str) -> StorageKey | None:
        if purpose not in PURPOSES or _EXPIRY.fullmatch(expires) is None:
            return None
        expected = self._mac(key, int(expires), purpose)
        if not hmac.compare_digest(expected.encode(), signature.encode()):
            return None
        now = int(self._clock())
        if not now <= int(expires) <= now + LINK_SECONDS:
            return None
        try:
            return StorageKey(key)
        except ValueError:
            return None


# Signed links: HMAC over key, expiry and purpose, 10 minutes, only for the caller's own workspace (B127).
