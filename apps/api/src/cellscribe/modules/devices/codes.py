import hashlib
import secrets

ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
LENGTH = 8
READ_AS = str.maketrans({"I": "1", "L": "1", "O": "0", " ": None, "-": None})


def new_code() -> str:
    drawn = "".join(secrets.choice(ALPHABET) for _ in range(LENGTH))
    return f"{drawn[:4]}-{drawn[4:]}"


def normalised(typed: str) -> str | None:
    plain = typed.upper().translate(READ_AS)
    if len(plain) != LENGTH or any(each not in ALPHABET for each in plain):
        return None
    return plain


def code_hash(plain: str) -> bytes:
    return hashlib.sha256(plain.encode("ascii")).digest()


# One-time enrolment codes: 40 bits of Crockford base 32 in two groups, read leniently, kept as SHA-256 only.
