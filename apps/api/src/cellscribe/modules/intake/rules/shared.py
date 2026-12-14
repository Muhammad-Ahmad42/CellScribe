from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import role_list_text
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text

AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES "
    "(core.current_workspace(), coalesce(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class WithheldAction(Strict):
    action: str
    code: Literal[
        "missing_capability", "infected_attachment", "sender_not_authenticated", "quarantine_not_scanned"
    ]
    reason: str = Field(min_length=1)
    required_roles: list[str]


def missing_capability(action: str, capability: Capability, what: str) -> WithheldAction:
    roles = required_roles_text(capability)
    reason = f"{role_list_text(roles)} can {what}."
    return WithheldAction(action=action, code="missing_capability", reason=reason, required_roles=list(roles))


async def write_audit(session: AsyncSession, action: str, target: str, detail: dict[str, object]) -> None:
    await session.execute(AUDIT, {"action": action, "target": target, "detail": detail})


# Shared by quarantine and the rules: withheld actions and audit events.
