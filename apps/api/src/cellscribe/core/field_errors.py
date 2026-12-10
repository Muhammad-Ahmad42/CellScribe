from collections.abc import Mapping, Sequence

from cellscribe.core.problems import FieldError

MAX_FIELD_ERRORS = 20
MAX_POINTER_LENGTH = 200
REQUEST_PARTS = {"body", "query", "path", "header", "cookie"}

FIXED_MESSAGES: Mapping[str, str] = {
    "missing": "is required",
    "extra_forbidden": "is not allowed",
    "json_invalid": "is not valid JSON",
    "uuid_parsing": "is not a valid ID",
    "uuid_type": "is not a valid ID",
    "enum": "is not one of the allowed values",
    "literal_error": "is not one of the allowed values",
    "string_too_short": "is too short",
    "string_too_long": "is too long",
    "too_short": "has too few items",
    "too_long": "has too many items",
    "greater_than": "is too small",
    "greater_than_equal": "is too small",
    "less_than": "is too large",
    "less_than_equal": "is too large",
    "string_pattern_mismatch": "has the wrong form",
    "datetime_parsing": "must be an RFC 3339 time",
    "datetime_from_date_parsing": "must be an RFC 3339 time",
    "date_parsing": "must be a date as YYYY-MM-DD",
    "date_from_datetime_parsing": "must be a date as YYYY-MM-DD",
}
TYPE_MESSAGE = "has the wrong type"
DEFAULT_MESSAGE = "is not valid"
TYPE_SUFFIXES = ("_type", "_parsing")


def json_pointer(location: Sequence[object]) -> str:
    parts = list(location)
    if parts and parts[0] in REQUEST_PARTS:
        parts = parts[1:]
    escaped = (str(part).replace("~", "~0").replace("/", "~1") for part in parts)
    return "".join(f"/{part}" for part in escaped)[:MAX_POINTER_LENGTH]


def fixed_message(kind: str) -> str:
    known = FIXED_MESSAGES.get(kind)
    if known is not None:
        return known
    if kind.endswith(TYPE_SUFFIXES):
        return TYPE_MESSAGE
    return DEFAULT_MESSAGE


def location_of(item: Mapping[str, object]) -> Sequence[object]:
    location = item.get("loc", ())
    return location if isinstance(location, list | tuple) else ()


def field_error(item: Mapping[str, object]) -> FieldError:
    return FieldError(
        pointer=json_pointer(location_of(item)), detail=fixed_message(str(item.get("type", "")))
    )


def field_errors(raw: Sequence[Mapping[str, object]]) -> list[FieldError]:
    return [field_error(item) for item in raw[:MAX_FIELD_ERRORS]]


def names_a_path_part(raw: Sequence[Mapping[str, object]]) -> bool:
    return any(list(location_of(item))[:1] == ["path"] for item in raw)


# Turns framework validation errors into capped field errors with fixed wording, never the framework's text.
