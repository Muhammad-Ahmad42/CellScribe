import os
from collections.abc import Mapping

from cryptography.fernet import Fernet, InvalidToken

from cellscribe.core.problems import UNAVAILABLE, ProblemError

KEY_VARIABLE = "CELLSCRIBE_SECRETS_KEY"


def cipher(environ: Mapping[str, str] | None = None) -> Fernet:
    source = os.environ if environ is None else environ
    try:
        return Fernet(source.get(KEY_VARIABLE, "").strip().encode("ascii"))
    except (ValueError, UnicodeEncodeError) as error:
        raise ProblemError(UNAVAILABLE, headers={"Retry-After": "30"}) from error


def seal(secret: str) -> bytes:
    return cipher().encrypt(secret.encode("utf-8"))


def unseal(sealed: bytes) -> str | None:
    try:
        return cipher().decrypt(sealed).decode("utf-8")
    except InvalidToken:
        return None


# Encrypts the secrets an admin types with a key from the environment, never from the database.
