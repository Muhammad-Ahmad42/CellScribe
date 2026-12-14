from collections.abc import Mapping

SERVICE_ALERTS: Mapping[str, tuple[str, str]] = {
    "report_late": ("A report is late", "A source has not sent its file by the usual time."),
    "data_health_low": ("Data health is low", "A day's data health fell below the workspace threshold."),
    "parse_failed": ("A file could not be read", "A file failed to load and needs a look."),
    "ai_spend_over": ("AI spend is over its limit", "The daily AI spend passed its limit."),
}
FALLBACK = ("A service alert", "Something needs attention in CellScribe.")


def alert_text(event: str) -> tuple[str, str]:
    return SERVICE_ALERTS.get(event, FALLBACK)


# The words of a service alert email, by event code.
