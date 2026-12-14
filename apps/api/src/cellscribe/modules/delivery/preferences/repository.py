from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

READ = text(
    "SELECT event_kind, enabled FROM delivery.notification_preference "
    "WHERE workspace_id = core.current_workspace() AND user_id = core.current_user_id() "
    "AND channel = 'email'"
)
UPSERT = text(
    "INSERT INTO delivery.notification_preference (workspace_id, user_id, event_kind, channel, enabled) "
    "VALUES (core.current_workspace(), core.current_user_id(), :kind, 'email', :enabled) "
    "ON CONFLICT (workspace_id, user_id, event_kind, channel) "
    "DO UPDATE SET enabled = EXCLUDED.enabled, updated_at = now()"
)
CLEAR = text(
    "DELETE FROM delivery.notification_preference WHERE workspace_id = core.current_workspace() "
    "AND user_id = core.current_user_id() AND channel = 'email' AND NOT (event_kind = ANY(:kept))"
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES "
    "(core.current_workspace(), coalesce(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))


async def read_choices(session: AsyncSession) -> dict[str, bool]:
    return {row.event_kind: row.enabled for row in (await session.execute(READ)).all()}


async def save_choices(session: AsyncSession, choices: dict[str, bool]) -> None:
    for kind, enabled in choices.items():
        await session.execute(UPSERT, {"kind": kind, "enabled": enabled})
    await session.execute(CLEAR, {"kept": list(choices)})


async def audit(session: AsyncSession, user: str, detail: dict[str, object]) -> None:
    await session.execute(
        AUDIT, {"action": "notification_preferences.replaced", "target": f"user:{user}", "detail": detail}
    )


# J2's database calls: the caller's own email choices, saved and cleared, kept to one person by policy.
