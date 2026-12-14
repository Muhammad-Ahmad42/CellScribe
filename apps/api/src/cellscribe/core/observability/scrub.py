from urllib.parse import urlsplit

DROPPED_KEYS = (
    "user",
    "breadcrumbs",
    "extra",
    "message",
    "logentry",
    "server_name",
    "modules",
    "tags",
)


def path_only(url: object) -> str | None:
    if not isinstance(url, str):
        return None
    parts = urlsplit(url)
    return f"{parts.scheme}://{parts.netloc}{parts.path}" if parts.scheme else parts.path


def _clean_request(request: object) -> dict[str, object] | None:
    if not isinstance(request, dict):
        return None
    method = request.get("method")
    return {"method": method if isinstance(method, str) else None, "url": path_only(request.get("url"))}


def _clean_frame(frame: object) -> object:
    if isinstance(frame, dict):
        return {
            key: value
            for key, value in frame.items()
            if key not in ("vars", "context_line", "pre_context", "post_context")
        }
    return frame


def _clean_exception(value: object) -> object:
    if not isinstance(value, dict):
        return value
    cleaned = {**value, "value": ""}
    stack = cleaned.get("stacktrace")
    if isinstance(stack, dict) and isinstance(stack.get("frames"), list):
        cleaned["stacktrace"] = {**stack, "frames": [_clean_frame(frame) for frame in stack["frames"]]}
    return cleaned


def scrub_event(event: dict[str, object], hint: object = None) -> dict[str, object]:
    cleaned = {key: value for key, value in event.items() if key not in DROPPED_KEYS}
    cleaned["request"] = _clean_request(event.get("request")) or {}
    exception = event.get("exception")
    if isinstance(exception, dict) and isinstance(exception.get("values"), list):
        cleaned["exception"] = {"values": [_clean_exception(value) for value in exception["values"]]}
    return cleaned


def drop_breadcrumb(crumb: object, hint: object = None) -> dict[str, object] | None:
    return None


# Strips an error report to exception type, stack and request path: no bodies, text, tokens or queries.
