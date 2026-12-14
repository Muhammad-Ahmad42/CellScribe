from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent.types import Rule, Settings

DEFAULT_RULES = (
    ("kpi_report", "send"),
    ("analysis_request", "send"),
    ("complaint", "approve"),
    ("alarm_notice", "hand_over"),
    ("change_completed", "hand_over"),
    ("management_request", "hand_over"),
    ("unknown", "quarantine"),
)
ENSURE = text(
    "INSERT INTO agent.setting (workspace_id) VALUES (core.current_workspace()) ON CONFLICT DO NOTHING"
)
ENSURE_RULE = text(
    "INSERT INTO agent.release_rule (workspace_id, email_type, rule) "
    "VALUES (core.current_workspace(), :email_type, :rule) ON CONFLICT DO NOTHING"
)
READ = text(
    "SELECT autonomy, confidence_floor, max_tool_calls, inside_domains, link_allowlist, "
    "max_tokens_in, max_tokens_out, max_seconds "
    "FROM agent.setting WHERE workspace_id = core.current_workspace()"
)
RULE = text(
    "SELECT email_type, rule, reviewer_first, recipient_list_id FROM agent.release_rule "
    "WHERE workspace_id = core.current_workspace() AND email_type = :email_type"
)


async def ensure_settings(session: AsyncSession) -> Settings:
    await session.execute(ENSURE)
    for email_type, rule in DEFAULT_RULES:
        await session.execute(ENSURE_RULE, {"email_type": email_type, "rule": rule})
    found = (await session.execute(READ)).mappings().one()
    return Settings(
        found["autonomy"],
        found["confidence_floor"],
        found["max_tool_calls"],
        tuple(found["inside_domains"]),
        tuple(found["link_allowlist"]),
        found["max_tokens_in"],
        found["max_tokens_out"],
        found["max_seconds"],
    )


async def rule_for(session: AsyncSession, email_type: str) -> Rule:
    found = (await session.execute(RULE, {"email_type": email_type})).mappings().one()
    return Rule(**dict(found))


# The agent's settings and release rules, made on first use with the safest defaults (S4).
