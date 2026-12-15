import re
from collections.abc import Mapping

KINDS = ("input_file", "step", "rules_and_models", "prompt_and_output", "approval", "admin", "support")
PREFIX_KIND: tuple[tuple[str, str], ...] = (
    ("intake.", "input_file"),
    ("load.", "input_file"),
    ("file.", "input_file"),
    ("analysis.", "step"),
    ("run.", "step"),
    ("job.", "step"),
    ("tool.", "step"),
    ("kpi.", "rules_and_models"),
    ("rules.", "rules_and_models"),
    ("model.", "rules_and_models"),
    ("model_call", "prompt_and_output"),
    ("note.", "prompt_and_output"),
    ("ai.", "prompt_and_output"),
    ("approval", "approval"),
    ("cause.", "approval"),
    ("workflow.approval", "approval"),
)
LABELS: Mapping[str, str] = {
    "approval.requested": "Approval requested",
    "approval.decided": "Approval decided",
    "approval.expired": "Approval expired",
    "approvers.changed": "Approvers changed",
    "cause.labelled": "Cause labelled",
    "model.cause_retrained": "Cause model retrained",
    "audit.verified": "Audit chain checked",
    "audit.verify_failed": "Audit chain check failed",
    "audit.exported": "Audit log exported",
}
ROW_ACTION = re.compile(r"^([a-z_]+)\.([a-z_]+)\.(insert|update|delete)$")
VERBS = {"insert": "Added", "update": "Changed", "delete": "Removed"}


def kind_of(action: str, supported: bool) -> str:
    if supported:
        return "support"
    for prefix, kind in PREFIX_KIND:
        if action.startswith(prefix):
            return kind
    return "admin"


def label_of(action: str) -> str:
    if action in LABELS:
        return LABELS[action]
    found = ROW_ACTION.fullmatch(action)
    if found is not None:
        return f"{VERBS[found.group(3)]} {found.group(2).replace('_', ' ')}"
    words = action.replace(".", " ").replace("_", " ").strip()
    return words[:1].upper() + words[1:] if words else "Event"


def patterns_of(kind: str) -> list[str]:
    return [f"{prefix}%" for prefix, each in PREFIX_KIND if each == kind]


def all_patterns() -> list[str]:
    return [f"{prefix}%" for prefix, _ in PREFIX_KIND]


# What an audit action means: its kind among P83's seven, and its words, with a fallback for unknown actions.
