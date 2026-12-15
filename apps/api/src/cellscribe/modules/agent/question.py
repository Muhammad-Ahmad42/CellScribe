from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent.classify import Classification
from cellscribe.modules.agent.release import is_inside
from cellscribe.modules.agent.types import Inbound, Settings

CLOSE_BEHIND = 15
RUNNER_UP_FLOOR = 30
ASKED = text(
    "SELECT 1 FROM agent.agent_run WHERE thread_id = :thread AND id <> :run "
    "AND (asked_at IS NOT NULL OR state = 'clarifying') LIMIT 1"
)
ACTIONS = {
    "kpi_report": "load the attached file as a KPI report and reply with the summary",
    "analysis_request": "check the cells you name and reply with what it finds",
    "complaint": "check the network for the customer complaint you forwarded",
    "alarm_notice": "pass it to a person in {workspace} as an alarm or outage notice",
    "change_completed": "pass it to a person in {workspace} as a completed change",
    "management_request": "pass your request for figures to a person in {workspace}",
}
FOLLOW_UP = {
    "analysis_request": (
        "If so, reply with the cells or cluster, the days and the KPIs, "
        'for example "check NR_0412_2, last 7 days".'
    ),
}
YES = "If so, reply yes."


@dataclass(frozen=True)
class Ask:
    pattern: str
    leading: str
    second: str | None


def pattern_of(found: Classification) -> Ask:
    second, score = found.second_type, found.second_confidence_pct
    close = (
        second is not None
        and second != found.email_type
        and second in ACTIONS
        and score is not None
        and score >= RUNNER_UP_FLOOR
        and found.confidence_pct - score <= CLOSE_BEHIND
    )
    return Ask("two_types" if close else "one_type", found.email_type, second if close else None)


def sentence(ask: Ask, workspace: str) -> str:
    first = ACTIONS[ask.leading].format(workspace=workspace)
    if ask.pattern == "two_types" and ask.second is not None:
        other = ACTIONS[ask.second].format(workspace=workspace)
        return f"Do you want CellScribe to {first}, or to {other}? Reply with the one you need."
    return f"Do you want CellScribe to {first}? {FOLLOW_UP.get(ask.leading, YES)}"


async def may_ask(session: AsyncSession, run_id: UUID, message: Inbound, found: Settings, kind: str) -> bool:
    if kind not in ACTIONS or message.automatic or not is_inside(message.from_addr, found):
        return False
    return await session.scalar(ASKED, {"thread": message.thread_id, "run": run_id}) is None


# The clarifying question's rules and fixed words: who may be asked, the pattern, the type phrases.
