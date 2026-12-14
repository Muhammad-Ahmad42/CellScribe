import logging

ERROR_LOGGERS = ("uvicorn.error", "asyncio")
ACCESS_LOGGER = "uvicorn.access"
PATH_ARGUMENT = 2


class NoErrorText(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        if record.exc_info is None and record.exc_text is None:
            return True
        kind = record.exc_info[0] if record.exc_info else None
        first = str(record.msg).strip().splitlines()[0] if str(record.msg).strip() else "error"
        record.msg = "%s (%s)"
        record.args = (first, kind.__name__ if kind is not None else "unknown")
        record.exc_info = None
        record.exc_text = None
        record.stack_info = None
        return True


class NoQueryString(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        found = record.args
        if not isinstance(found, tuple) or len(found) <= PATH_ARGUMENT:
            return True
        path = found[PATH_ARGUMENT]
        if isinstance(path, str):
            record.args = (*found[:PATH_ARGUMENT], path.split("?", 1)[0], *found[PATH_ARGUMENT + 1 :])
        return True


def _add_once(name: str, kind: type[logging.Filter]) -> None:
    logger = logging.getLogger(name)
    if not any(isinstance(present, kind) for present in logger.filters):
        logger.addFilter(kind())


def install_server_log_filters() -> None:
    for name in ERROR_LOGGERS:
        _add_once(name, NoErrorText)
    _add_once(ACCESS_LOGGER, NoQueryString)


# Backstops on Uvicorn's and asyncio's loggers: no exception text or traceback, no query in access lines.
