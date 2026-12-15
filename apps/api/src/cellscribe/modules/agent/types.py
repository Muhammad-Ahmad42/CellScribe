from dataclasses import dataclass
from datetime import datetime
from uuid import UUID


@dataclass(frozen=True)
class Inbound:
    message_id: UUID
    thread_id: UUID
    from_addr: str
    from_name: str | None
    subject: str
    body: str
    received_at: datetime
    gate: str | None
    automatic: bool = False
    references: str = ""


@dataclass(frozen=True)
class RunRow:
    id: UUID
    message_id: UUID
    thread_id: UUID
    attempt: int
    state: str
    autonomy: str
    email_type: str | None
    tool_calls: int
    finished: bool
    outcome_code: str | None


@dataclass(frozen=True)
class Settings:
    autonomy: str
    confidence_floor: int
    max_tool_calls: int
    inside_domains: tuple[str, ...]
    link_allowlist: tuple[str, ...]
    max_tokens_in: int = 30000
    max_tokens_out: int = 4000
    max_seconds: int = 600


@dataclass(frozen=True)
class Rule:
    email_type: str
    rule: str
    reviewer_first: bool
    recipient_list_id: UUID | None


# Plain values the agent module passes around: the inbound email, a run row, the settings and one rule.
