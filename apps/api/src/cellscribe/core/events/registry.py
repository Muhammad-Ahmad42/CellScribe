from collections.abc import Mapping
from dataclasses import dataclass
from enum import StrEnum
from typing import Literal

Channel = Literal["workspace", "user"]


class EventType(StrEnum):
    APPROVAL_REQUESTED = "approval.requested"
    APPROVAL_DECIDED = "approval.decided"
    MEMBERSHIP_CHANGED = "membership.changed"
    NOTIFICATION_CREATED = "notification.created"
    NOTIFICATION_READ = "notification.read"
    JOB_PROGRESS = "job.progress"
    LOAD_FAILED = "load.failed"
    ISSUE_CREATED = "issue.created"
    CAUSE_LABELLED = "cause.labelled"
    REPORT_READY = "report.ready"
    REPORT_SENT = "report.sent"
    REPLY_UPDATED = "reply.updated"
    REPLY_SENT = "reply.sent"
    AGENT_RUN_UPDATED = "agent_run.updated"
    QUARANTINE_CHANGED = "quarantine.changed"


RESET = "reset"


@dataclass(frozen=True)
class EventRule:
    channel: Channel
    resource_types: frozenset[str]


def _rule(channel: Channel, *resource_types: str) -> EventRule:
    return EventRule(channel, frozenset(resource_types))


RULES: Mapping[EventType, EventRule] = {
    EventType.APPROVAL_REQUESTED: _rule("workspace", "approval"),
    EventType.APPROVAL_DECIDED: _rule("workspace", "approval"),
    EventType.MEMBERSHIP_CHANGED: _rule("workspace", "membership"),
    EventType.NOTIFICATION_CREATED: _rule("user", "notification"),
    EventType.NOTIFICATION_READ: _rule("user", "notification"),
    EventType.JOB_PROGRESS: _rule(
        "workspace", "job", "run", "file", "load", "change", "question", "report", "audit_chain"
    ),
    EventType.LOAD_FAILED: _rule("workspace", "load"),
    EventType.ISSUE_CREATED: _rule("workspace", "issue", "run"),
    EventType.CAUSE_LABELLED: _rule("workspace", "cause"),
    EventType.REPORT_READY: _rule("workspace", "report"),
    EventType.REPORT_SENT: _rule("workspace", "report"),
    EventType.REPLY_UPDATED: _rule("workspace", "reply"),
    EventType.REPLY_SENT: _rule("workspace", "reply"),
    EventType.AGENT_RUN_UPDATED: _rule("workspace", "agent_run"),
    EventType.QUARANTINE_CHANGED: _rule("workspace", "email"),
}


def rule_for(event_type: EventType) -> EventRule:
    return RULES[event_type]


def stream_types() -> frozenset[str]:
    return frozenset({*(kind.value for kind in EventType), RESET})


# The event types of 07 §8 and the contract's LiveEventType: each one's channel and the resources it names.
