import re
from collections.abc import Iterable

FAULT_FAMILIES = (
    "capacity",
    "interference",
    "coverage",
    "mobility",
    "accessibility",
    "retainability",
    "transport",
    "power",
)
APPROVAL_SUBJECT_TYPES = (
    "note",
    "reply",
    "complaint_reply",
    "external_reply",
    "report",
    "compliance_pack",
    "ticket",
    "change_draft",
    "recipient_list_change",
)
APPROVAL_REASON_CODES = (
    "figure_wrong",
    "cause_wrong",
    "not_enough_evidence",
    "not_a_real_issue",
    "needs_person",
    "wrong_recipients",
    "verdict_wrong",
    "needs_rewording",
    "files_missing",
    "address_wrong",
    "should_not_get_it",
    "someone_missing",
    "other",
)
SEVERITIES = ("critical", "major", "minor")
EMAIL_TYPES = (
    "kpi_report",
    "analysis_request",
    "complaint",
    "alarm_notice",
    "change_completed",
    "management_request",
    "unknown",
)
AUTONOMY_LEVELS = ("observe", "advise", "act_with_approval")
AGENT_RUN_STATES = (
    "classifying",
    "clarifying",
    "extracting",
    "planning",
    "running_tools",
    "drafting",
    "checking",
    "releasing",
    "waiting",
    "sending",
    "done",
    "closed",
    "failed",
    "needs_attention",
)
AGENT_TOOLS = (
    "ingest_attachment",
    "data_health",
    "rank_worst_cells",
    "explain_cell",
    "kpi_trend",
    "neighbour_check",
    "what_changed",
    "cells_near",
    "outage_status",
    "compliance_pack",
    "register_change",
    "upsert_ticket",
    "send_reply",
    "draft_parameter_change",
)
DRAFT_KINDS = ("reply", "complaint_reply", "external_reply", "ticket", "change_draft")
HOLD_REASONS = (
    "sender_not_allowed",
    "authentication_failed",
    "type_not_allowed",
    "too_large",
    "infected",
    "archive_limits",
    "sender_limit",
    "workspace_limit",
    "unknown_type",
    "scan_unavailable",
)
REPORT_KINDS = ("daily", "weekly", "monthly", "on_demand")
REPORT_STATUSES = ("generating", "built", "waiting_for_approval", "sent", "failed")
NOTIFICATION_KINDS = (
    "approval_requested",
    "alert",
    "report_sent",
    "analysis_finished",
    "quarantine_held",
    "service_alert",
    "reply_send_failed",
    "report_not_built",
    "hand_over",
    "audit_chain_broken",
)
PREFERENCE_KINDS = ("approval_requested", "alert", "report_sent", "quarantine_held", "service_alert")

_WORD = re.compile(r"^[a-z][a-z0-9_]*$")


def sql_list(values: Iterable[str]) -> str:
    words = list(values)
    if not words or not all(_WORD.fullmatch(word) for word in words):
        raise ValueError(f"expected lower-case words, got {words!r}")
    return ", ".join(f"'{word}'" for word in words)


# Closed value lists the migrations' CHECK constraints share, rendered as quoted SQL lists.
