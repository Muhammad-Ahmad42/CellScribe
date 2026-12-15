from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs import repository as jobs
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.agent import audit, repository, settings
from cellscribe.modules.agent.manager_reads import ReplyFigures, TypeFigures, emails_by_type, reply_figures
from cellscribe.modules.agent.schemas import AgentRunRerunAccepted, AgentSettings, JobRef, ReleaseRule
from cellscribe.modules.agent.texts import AGENT_RUN_NOT_RERUNNABLE, NOT_RERUNNABLE_DETAIL, RULE_LABELS
from cellscribe.modules.delivery.service import agent_mail

RERUNNABLE = ("failed", "needs_attention", "closed")
SENT = text("SELECT count(*) FROM agent.reply WHERE run_id = :run AND state IN ('sending', 'sent')")
RULES = text(
    "SELECT email_type, rule, reviewer_first FROM agent.release_rule "
    "WHERE workspace_id = core.current_workspace() ORDER BY email_type"
)
DAILY_LIST = text(
    "SELECT recipient_list_id FROM agent.release_rule "
    "WHERE workspace_id = core.current_workspace() AND email_type = 'kpi_report'"
)
VERSION = text("SELECT version FROM agent.setting WHERE workspace_id = core.current_workspace()")


async def rerun(session: AsyncSession, run_id: UUID) -> AgentRunRerunAccepted:
    previous = await repository.get_run(session, run_id)
    if previous is None:
        raise ProblemError(NOT_FOUND)
    sent = int(await session.scalar(SENT, {"run": run_id}) or 0)
    if previous.state not in RERUNNABLE or sent:
        raise ProblemError(AGENT_RUN_NOT_RERUNNABLE, NOT_RERUNNABLE_DETAIL)
    attempt = await repository.attempts(session, previous.message_id) + 1
    new = repository.NewRun(previous.message_id, previous.thread_id, previous.autonomy, attempt, previous.id)
    made = await repository.start_run(session, new)
    job = await jobs.enqueue(session, "agent", {"run_id": str(made.id)}, f"agent:run:{made.id}")
    await repository.set_job(session, made.id, job)
    detail: dict[str, object] = {"from": str(run_id)}
    await audit.record_person(session, "agent_run.rerun", f"agent.agent_run:{made.id}", detail)
    return AgentRunRerunAccepted(run_id=made.id, attempt=attempt, job=JobRef(id=str(job)))


async def read_settings(
    session: AsyncSession, can_edit: bool, roles: list[str], reason: str
) -> AgentSettings:
    found = await settings.ensure_settings(session)
    rules = [
        ReleaseRule(
            email_type=each["email_type"],
            rule=each["rule"],
            reviewer_first=each["reviewer_first"],
            rule_label=RULE_LABELS[each["rule"]],
            editable=each["email_type"] in ("kpi_report", "analysis_request"),
        )
        for each in (await session.execute(RULES)).mappings()
    ]
    version = int(await session.scalar(VERSION) or 1)
    options = [{"id": each[0], "name": each[1]} for each in await agent_mail.approved_internal_lists(session)]
    chosen = await session.scalar(DAILY_LIST)
    current = next((each for each in options if each["id"] == chosen), None)
    withheld = (
        []
        if can_edit
        else [{"action": "edit", "code": "missing_capability", "reason": reason, "required_roles": roles}]
    )
    return AgentSettings.model_validate(
        {
            "autonomy": found.autonomy,
            "confidence_floor_pct": found.confidence_floor,
            "release_rules": rules,
            "kpi_report_list": current,
            "list_options": options,
            "inside_domains": list(found.inside_domains),
            "version": version,
            "allowed_actions": ["edit"] if can_edit else [],
            "withheld_actions": withheld,
        }
    )


__all__ = ["ReplyFigures", "TypeFigures", "emails_by_type", "read_settings", "reply_figures", "rerun"]


# The agent's route rules: run again as a new attempt (never after a send), and the settings read.
