from collections.abc import Iterable

from cellscribe.modules.intake.gate.files import Checked

ORDER = (
    "sender_not_allowed",
    "authentication_failed",
    "infected",
    "type_not_allowed",
    "too_large",
    "archive_limits",
    "scan_unavailable",
    "unknown_type",
    "sender_limit",
    "workspace_limit",
)
VERDICT_REASONS = {
    "infected": "infected",
    "type_not_allowed": "type_not_allowed",
    "too_large": "too_large",
    "archive_limits": "archive_limits",
    "not_checked": "scan_unavailable",
}


def file_reasons(files: Iterable[Checked]) -> set[str]:
    return {VERDICT_REASONS[file.verdict] for file in files if file.verdict in VERDICT_REASONS}


def ordered(found: Iterable[str]) -> tuple[str, ...]:
    wanted = set(found)
    return tuple(reason for reason in ORDER if reason in wanted)


# The hold reasons found, one set per check, listed in the order the quarantine card reads them.
