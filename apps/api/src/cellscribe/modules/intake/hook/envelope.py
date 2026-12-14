from urllib.parse import unquote_to_bytes


def decode(value: str) -> str:
    return unquote_to_bytes(value).decode("utf-8", errors="replace").replace("\x00", "")


def normalise_recipient(value: str) -> str:
    return decode(value).strip().lower()


# The envelope values: percent-decoding and the recipient's normal form.
