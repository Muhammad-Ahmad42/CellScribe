import unicodedata

from cellscribe.modules.intake.untrusted import is_hidden

MAX_NAME = 255
MAX_SUFFIX = 16


def _kept(character: str) -> bool:
    return not is_hidden(character)


def _shortened(name: str) -> str:
    if len(name) <= MAX_NAME:
        return name
    stem, dot, suffix = name.rpartition(".")
    if dot and stem and len(suffix) < MAX_SUFFIX:
        return stem[: MAX_NAME - len(suffix) - 1] + "." + suffix
    return name[:MAX_NAME]


def clean_file_name(raw: str) -> str | None:
    text = unicodedata.normalize("NFC", raw)
    base = text.replace("\\", "/").rsplit("/", 1)[-1]
    kept = "".join(character for character in base if _kept(character)).strip()
    if kept in ("", ".", ".."):
        return None
    return _shortened(kept)


# File names: NFC, the base name only, hidden and control characters removed, at most 255.
