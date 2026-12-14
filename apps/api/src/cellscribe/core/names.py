import re
import unicodedata

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError

HIDDEN_CATEGORIES = frozenset({"Cc", "Cf", "Cs", "Co", "Zl", "Zp"})
ANGLE_BRACKETS = "<>"
ADDRESS_LIKE = re.compile(r"\S@\S|@[A-Za-z0-9]")
LINK_LIKE = re.compile(
    r"(?:[A-Za-z][A-Za-z0-9+.-]*://|\bwww\.|\b[A-Za-z0-9-]+\.(?:com|net|org|io|co|info|biz|xyz|app|dev)\b)",
    re.IGNORECASE,
)
REPEATED_SEPARATOR = re.compile(r"[.-]{2}")
RESERVED_LOCAL_PARTS = frozenset(
    {
        "abuse",
        "admin",
        "administrator",
        "cellscribe",
        "hostmaster",
        "info",
        "mailer-daemon",
        "no-reply",
        "noreply",
        "postmaster",
        "root",
        "security",
        "support",
        "webmaster",
    }
)
NAME_REFUSED = "Use letters, digits and ordinary punctuation only."
LOCAL_REFUSED = "Use no two dots or hyphens in a row."
LOCAL_RESERVED = "That address is kept for the CellScribe team. Try another."


def has_hidden_character(value: str) -> bool:
    return any(unicodedata.category(character) in HIDDEN_CATEGORIES for character in value)


def name_problem(value: str) -> str | None:
    if has_hidden_character(value) or any(mark in value for mark in ANGLE_BRACKETS):
        return NAME_REFUSED
    if ADDRESS_LIKE.search(value) or LINK_LIKE.search(value):
        return NAME_REFUSED
    return None


def name_error(pointer: str, value: str) -> FieldError | None:
    found = name_problem(value)
    return None if found is None else FieldError(pointer=pointer, detail=found, code="name_not_allowed")


def local_part_error(pointer: str, value: str) -> FieldError | None:
    if REPEATED_SEPARATOR.search(value):
        return FieldError(pointer=pointer, detail=LOCAL_REFUSED)
    if value.lower() in RESERVED_LOCAL_PARTS:
        return FieldError(pointer=pointer, detail=LOCAL_RESERVED, code="reserved_name")
    return None


def refuse_any(errors: list[FieldError | None]) -> None:
    found = [error for error in errors if error is not None]
    if found:
        raise ProblemError(VALIDATION, errors=found)


# The name rule of P184, the mailbox local-part rule of P185 and the reserved list, as 422 field errors.
