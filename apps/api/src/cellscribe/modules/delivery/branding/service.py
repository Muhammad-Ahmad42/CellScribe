import json
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import role_list_text
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.etags import IfMatch
from cellscribe.core.problems import CONTENT_CHANGED, NOT_FOUND, ProblemError
from cellscribe.integrations.storage.interface import ObjectMissingError, Storage
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.modules.delivery.branding import repository
from cellscribe.modules.delivery.branding.repository import BrandingRow, NewState
from cellscribe.modules.delivery.branding.schemas import (
    Branding,
    BrandingLogo,
    BrandingUpdate,
    WithheldAction,
)

CHANGED = "This item changed since you opened it."
FORMER_MEMBER = "Former member"


def actions(context: WorkspaceContext) -> tuple[list[str], list[WithheldAction]]:
    if Capability.BRANDING_MANAGE in context.capabilities:
        return ["edit"], []
    roles = required_roles_text(Capability.BRANDING_MANAGE)
    reason = f"This needs the {role_list_text(roles)} role."
    return [], [
        WithheldAction(action="edit", code="missing_capability", reason=reason, required_roles=list(roles))
    ]


def view(context: WorkspaceContext, row: BrandingRow) -> Branding:
    allowed, withheld = actions(context)
    url = f"/v1/workspaces/{context.workspace_id}/branding/logo?version={row.version}"
    return Branding.model_validate(
        {
            "display_name": row.display_name,
            "logo_url": url if row.logo is not None else None,
            "logo": None if row.logo is None else BrandingLogo.model_validate(row.logo),
            "version": row.version,
            "allowed_actions": allowed,
            "withheld_actions": withheld,
        }
    )


async def current(session: AsyncSession, *, locked: bool = False) -> BrandingRow:
    if locked:
        await repository.lock(session)
    row = await repository.read(session)
    if row is None:
        return BrandingRow(await repository.default_name(session), 1, None, None, None)
    return row


def require_version(row: BrandingRow, expected: IfMatch) -> None:
    if not expected.matches(row.version):
        raise ProblemError(CONTENT_CHANGED, CHANGED)


async def get_branding(context: WorkspaceContext) -> Branding:
    async with context.transaction() as session:
        return view(context, await current(session))


async def rename(
    session: AsyncSession, context: WorkspaceContext, body: BrandingUpdate, expected: IfMatch
) -> Branding:
    row = await current(session, locked=True)
    require_version(row, expected)
    state = NewState(
        body.display_name, row.version + 1, context.user_id, row.logo, row.logo_key, row.logo_mail_key
    )
    await repository.save(session, state, None if row.logo is None else json.dumps(row.logo))
    await repository.audit(session, "branding.updated", state.version)
    return view(context, await current(session))


async def replace_logo(
    session: AsyncSession,
    context: WorkspaceContext,
    expected: IfMatch,
    uploaded: dict[str, object],
    keys: tuple[StorageKey, StorageKey, UUID],
) -> Branding:
    row = await current(session, locked=True)
    require_version(row, expected)
    names = await repository.member_names(session)
    uploaded["uploaded_by"] = {
        "id": str(context.user_id),
        "name": names.get(context.user_id) or FORMER_MEMBER,
    }
    uploaded["uploaded_at"] = datetime.now(UTC).isoformat()
    state = NewState(
        row.display_name, row.version + 1, context.user_id, uploaded, keys[0].value, keys[1].value
    )
    details = json.dumps(uploaded)
    await repository.close_span(session, row.version)
    await repository.open_span(session, keys[2], state, details)
    await repository.save(session, state, details)
    await repository.audit(session, "branding.logo_set", state.version)
    return view(context, await current(session))


async def remove_logo(context: WorkspaceContext, expected: IfMatch) -> Branding:
    async with context.transaction() as session:
        row = await current(session, locked=True)
        require_version(row, expected)
        if row.logo is None:
            return view(context, row)
        state = NewState(row.display_name, row.version + 1, context.user_id, None, None, None)
        await repository.close_span(session, row.version)
        await repository.save(session, state, None)
        await repository.audit(session, "branding.logo_removed", state.version)
        return view(context, await current(session))


async def logo_bytes(context: WorkspaceContext, storage: Storage, version: int | None) -> bytes:
    async with context.transaction() as session:
        key = await repository.key_for(session, version)
    if key is None:
        raise ProblemError(NOT_FOUND)
    try:
        return await storage.get(StorageKey(key))
    except ObjectMissingError as error:
        raise ProblemError(NOT_FOUND) from error


# Branding rules: a missing row reads as version 1; each write bumps the version and keeps logo spans.
