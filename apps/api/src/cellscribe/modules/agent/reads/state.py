from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import TextClause, text

EMAIL_COLUMNS = (
    "v.id, v.thread_id, v.received_at, v.from_name, v.from_addr, v.subject, v.gate, v.hold_id, "
    "v.hold_stage, v.hold_reasons, v.held_at, v.attachment_count, v.email_type AS thread_type, "
    "r.id AS run_id, r.state AS run_state, r.waiting_on, r.outcome_code, r.email_type AS run_type, "
    "r.classification, r.finished_at, r.waiting_since, r.asked_at, p.id AS reply_id, p.state AS reply_state, "
    "p.release, p.sent_at"
)
EMAIL_FROM = (
    "FROM intake.email_view v LEFT JOIN LATERAL (SELECT * FROM agent.agent_run x "
    "WHERE x.message_id = v.id AND x.workspace_id = v.workspace_id "
    "ORDER BY x.attempt DESC LIMIT 1) r ON true "
    "LEFT JOIN agent.reply p ON p.run_id = r.id AND p.kind = 'reply' AND p.workspace_id = v.workspace_id"
)
HANDED_OVER = {
    "reply_rejected": "reply_rejected",
    "approval_expired": "approval_expired",
    "observe_level": "observe_level",
    "low_confidence": "low_confidence",
    "loop_guard": "loop_guard",
    "no_answer": "no_answer",
    "hand_over_rule": "type_rule",
    "outside_sender": "type_rule",
}
STEPS = frozenset(
    {"classifying", "extracting", "planning", "running_tools", "drafting", "checking", "releasing", "sending"}
)
Detail = dict[str, object]


@dataclass(frozen=True)
class EmailRow:
    id: UUID
    thread_id: UUID
    received_at: datetime
    from_name: str | None
    from_addr: str
    subject: str | None
    gate: str | None
    hold_id: UUID | None
    hold_stage: str | None
    hold_reasons: list[str] | None
    held_at: datetime | None
    attachment_count: int
    thread_type: str | None
    run_id: UUID | None
    run_state: str | None
    waiting_on: str | None
    outcome_code: str | None
    run_type: str | None
    classification: dict[str, object] | None
    finished_at: datetime | None
    waiting_since: datetime | None
    asked_at: datetime | None
    reply_id: UUID | None
    reply_state: str | None
    release: str | None
    sent_at: datetime | None

    @property
    def held(self) -> bool:
        return self.hold_id is not None or self.gate == "quarantine"


def email_sql(where: str) -> TextClause:
    return text(f"SELECT {EMAIL_COLUMNS} {EMAIL_FROM} WHERE {where}")


def detail(code: str | None = None, step: str | None = None, **more: object) -> Detail:
    base: Detail = {
        "code": code,
        "step": step,
        "hold_reason": None,
        "at": None,
        "approver_label": None,
        "waiting_since": None,
        "waiting_for_you": False,
        "released_by_name": None,
    }
    return {**base, **more}


def _closed(row: EmailRow) -> tuple[str, Detail]:
    if row.outcome_code == "answered":
        return "processing", detail(step="classifying")
    code = HANDED_OVER.get(str(row.outcome_code))
    if code is not None:
        return "handed_over", detail(code, at=row.finished_at)
    return "failed", detail("step_failed", at=row.finished_at)


def _after_run(row: EmailRow) -> tuple[str, Detail]:
    run = row.run_state
    found: dict[str | None, tuple[str, Detail]] = {
        "waiting": ("waiting", detail(step="releasing", waiting_since=row.waiting_since)),
        "done": ("sent", detail(row.release or "after_approval", at=row.sent_at)),
        "clarifying": ("asked_sender", detail(at=row.asked_at)),
        "needs_attention": ("failed", detail("needs_attention")),
        "failed": ("failed", detail("step_failed" if row.outcome_code == "stopped" else "delivery_failed")),
    }
    if run == "closed":
        return _closed(row)
    if run in found:
        return found[run]
    return "processing", detail(step=run if run in STEPS else "classifying")


def state_of(row: EmailRow) -> tuple[str, Detail]:
    if row.held:
        reasons = row.hold_reasons or []
        return "quarantined", detail(hold_reason=reasons[0] if reasons else None, at=row.held_at)
    if row.gate is None:
        return "processing", detail(step="gating")
    if row.run_id is None:
        return "processing", detail(step="received")
    return _after_run(row)


def type_of(row: EmailRow) -> str:
    return "unknown" if row.held else str(row.run_type or row.thread_type or "unknown")


def confidence_of(row: EmailRow) -> dict[str, object] | None:
    pct = None if not row.classification else row.classification.get("confidence_pct")
    if not isinstance(pct, int):
        return None
    return {"word": "High" if pct >= 90 else ("Medium" if pct >= 70 else "Low"), "pct": pct}


def unclassified(row: EmailRow) -> str | None:
    if confidence_of(row) is not None:
        return None
    return "held_at_gate" if row.held else "not_yet"


# F1 and F2's computed email state: from the message's gate verdict, its latest run and its reply.
