import re

MAX_CHARS = 4000
_LINK = re.compile(
    r"(?:[a-z][a-z0-9+.-]*://|\bwww\.|\bmailto:|\bdata:|\]\(|"
    r"\b[\w-]+\.(?:com|net|org|io|app|dev|info|co|ai|xyz|ru|cn|me|ly|gg|tk)\b)",
    re.IGNORECASE,
)
_MARKUP = re.compile(r"<\s*[/!?]?[A-Za-z]|&#?\w+;|```|^\s*#{1,6}\s|!\[|<!--", re.MULTILINE)


class OutputRefusedError(Exception):
    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def refuse_reason(text: str) -> str | None:
    if len(text) > MAX_CHARS:
        return "too_long"
    if _LINK.search(text):
        return "link"
    if _MARKUP.search(text):
        return "markup"
    return None


def require_clean(text: str) -> None:
    reason = refuse_reason(text)
    if reason:
        raise OutputRefusedError(reason)


# Refuses output that holds links, markup or more than 4,000 characters.
