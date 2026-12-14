import logging

from opentelemetry import trace

from cellscribe.core.logs import APP_LOGGER, HANDLER_NAME

FILTER_NAME = "cellscribe-trace-link"


class TraceLinkFilter(logging.Filter):
    def __init__(self) -> None:
        super().__init__(name=FILTER_NAME)

    def filter(self, record: logging.LogRecord) -> bool:
        if not isinstance(record.__dict__.get("trace_id"), str):
            context = trace.get_current_span().get_span_context()
            if context.is_valid:
                record.__dict__["trace_id"] = format(context.trace_id, "032x")
        return True


def link_logs_to_spans() -> None:
    for handler in logging.getLogger(APP_LOGGER).handlers:
        if handler.get_name() == HANDLER_NAME and not any(
            isinstance(f, TraceLinkFilter) for f in handler.filters
        ):
            handler.addFilter(TraceLinkFilter())


# Fills a log line's trace_id from the active span when the code did not already name one.
