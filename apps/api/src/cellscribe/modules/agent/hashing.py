import hashlib


def content_hash(subject: str, body: str) -> str:
    return "sha256:" + hashlib.sha256(f"{subject}\n{body}".encode()).hexdigest()


# The content hash of a draft: its subject and text, in the contract's sha256 form.
