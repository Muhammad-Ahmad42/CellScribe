from collections.abc import Mapping
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery.notifications.schemas import Target
from cellscribe.modules.workflow import audience

Resolved = tuple[dict[str, Any], Target | None, str]
WORKSPACE_NAME = text("SELECT core.current_workspace_name()")
PERSON = text("SELECT display_name FROM core.member_names() WHERE user_id = :user")


def _target(nav: str, **params: object) -> Target:
    return Target(nav_id=nav, params={key: str(value) for key, value in params.items()})


async def approval(session: AsyncSession, row: Mapping[str, Any], workspace: UUID) -> Resolved | None:
    found = await audience.standing_of(session, UUID(str(row["resource_id"])))
    if found is None:
        return None
    status, subject_type, info = found
    if info is None:
        return None
    params = {"subject_type": subject_type, "label": info.label}
    target = _target(info.target_nav, workspaceId=workspace, **info.target_params)
    return params, target, "open" if status == "pending" else "decided"


def hand_over(row: Mapping[str, Any], workspace: UUID) -> Resolved:
    email, _, kind = str(row["resource_id"]).partition(":")
    return {"email_type": kind}, _target("emailAgent.email", workspaceId=workspace, emailId=email), "open"


def send_failed(row: Mapping[str, Any], workspace: UUID) -> Resolved:
    reply, _, tail = str(row["resource_id"]).partition(":")
    kind, _, attempts = tail.rpartition(":")
    params = {"email_type": kind, "attempts": int(attempts) if attempts.isdigit() else 3}
    return params, _target("emailAgent.reply", workspaceId=workspace, replyId=reply), "open"


async def admin_assigned(session: AsyncSession, row: Mapping[str, Any], workspace: UUID) -> Resolved | None:
    person = await session.scalar(PERSON, {"user": UUID(str(row["resource_id"]))})
    name = await session.scalar(WORKSPACE_NAME)
    if not person or not name:
        return None
    params = {"person_name": str(person), "workspace_name": str(name)}
    return params, _target("organisation.memberships", workspaceId=workspace), "open"


# Resolvers for the kinds of other modules: approvals, hand-overs, failed replies and new workspace admins.
