import json
import logging
import sys
from datetime import UTC, datetime

APP_LOGGER = "cellscribe"
HANDLER_NAME = "cellscribe-json"
CONTEXT_FIELDS = ("trace_id", "error_class", "method", "route")


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        entry = {
            "time": datetime.fromtimestamp(record.created, tz=UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        if record.exc_info is not None and record.exc_info[0] is not None:
            entry["error"] = record.exc_info[0].__name__
        for name in CONTEXT_FIELDS:
            value = record.__dict__.get(name)
            if isinstance(value, str):
                entry[name] = value
        return json.dumps(entry, ensure_ascii=True)


def configure_logging(level: int = logging.INFO) -> logging.Handler:
    logger = logging.getLogger(APP_LOGGER)
    logger.setLevel(level)
    for handler in logger.handlers:
        if handler.get_name() == HANDLER_NAME:
            return handler
    handler = logging.StreamHandler(sys.stderr)
    handler.set_name(HANDLER_NAME)
    handler.setFormatter(JsonFormatter())
    logger.addHandler(handler)
    return handler


# The API's own logs: one escaped JSON line per record on stderr at INFO, with named context and no traceback.
