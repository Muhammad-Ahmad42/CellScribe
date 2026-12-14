from zoneinfo import available_timezones

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.membership import read_organisation
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, require_match, require_updated
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.problems import FORBIDDEN, NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.admin.settings import repository
from cellscribe.modules.admin.settings.repository import SettingsRow
from cellscribe.modules.admin.settings.schemas import (
    SettingsAction,
    WorkspaceSettings,
    WorkspaceSettingsUpdate,
)
from cellscribe.modules.admin.settings.withheld import WithheldAction, missing_capability, zone_withheld

DETAILS = ("name", "operator_name", "region")
LIMITS = ("data_health_threshold", "stale_after_hours")
DEFAULT_THRESHOLD = 80
DEFAULT_STALE = 26


def _refusal(pointer: str, detail: str) -> ProblemError:
    return ProblemError(FORBIDDEN, detail, [FieldError(pointer=pointer, detail=detail)])


async def is_org_admin(context: WorkspaceContext) -> bool:
    found = await read_organisation(context.sessions, context.user_id, context.organisation_id)
    return found.is_admin


def view(row: SettingsRow, context: WorkspaceContext, org_admin: bool) -> WorkspaceSettings:
    managing = Capability.SETTINGS_MANAGE in context.capabilities
    allowed: list[SettingsAction] = ["edit_details", "edit_limits"] if managing else []
    withheld: list[WithheldAction] = []
    if not managing:
        withheld = [
            missing_capability("edit_details", Capability.SETTINGS_MANAGE, "change the details"),
            missing_capability("edit_limits", Capability.SETTINGS_MANAGE, "change the limits"),
        ]
    if org_admin:
        allowed.append("edit_time_zone")
    else:
        withheld.append(zone_withheld())
    threshold = row.settings.get("data_health_threshold", DEFAULT_THRESHOLD)
    stale = row.settings.get("stale_after_hours", DEFAULT_STALE)
    return WorkspaceSettings(
        id=row.id,
        name=row.name,
        operator_name=row.operator_name,
        region=row.region,
        time_zone=row.time_zone,
        data_health_threshold=int(threshold) if isinstance(threshold, int | float) else DEFAULT_THRESHOLD,
        stale_after_hours=int(stale) if isinstance(stale, int | float) else DEFAULT_STALE,
        version=row.version,
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


async def read_settings(context: WorkspaceContext) -> tuple[WorkspaceSettings, bool]:
    admin = await is_org_admin(context)
    async with context.transaction() as session:
        row = await repository.read_settings(session)
    if row is None:
        raise ProblemError(NOT_FOUND)
    return view(row, context, admin), admin


def check_fields(sent: dict[str, object], context: WorkspaceContext, org_admin: bool) -> None:
    managing = Capability.SETTINGS_MANAGE in context.capabilities
    for name in sent:
        if name == "time_zone" and not org_admin:
            raise _refusal("/time_zone", "Your organisation admin sets the time zone.")
        if name != "time_zone" and not managing:
            raise _refusal(f"/{name}", "Workspace admins change these settings.")
    zone = sent.get("time_zone")
    if isinstance(zone, str) and zone not in available_timezones():
        detail = "This time zone is not known."
        raise ProblemError(VALIDATION, detail, [FieldError(pointer="/time_zone", detail=detail)])


async def apply_update(
    session: AsyncSession,
    context: WorkspaceContext,
    body: WorkspaceSettingsUpdate,
    expected: IfMatch,
    admin: bool,
) -> Answer:
    sent = body.model_dump(exclude_none=True)
    check_fields(sent, context, admin)
    row = await repository.read_settings(session)
    if row is None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, row.version)
    version = row.version
    changed = {key: value for key, value in sent.items() if key in DETAILS or key in LIMITS}
    if changed:
        limits = {
            key: int(value) for key, value in changed.items() if key in LIMITS and isinstance(value, int)
        }
        moved = await repository.update_details(session, context.workspace_id, changed, limits, version)
        require_updated(0 if moved is None else 1)
        version = version + 1
    zone = sent.get("time_zone")
    if isinstance(zone, str) and zone != row.time_zone:
        require_updated(1 if await repository.set_zone(session, context.workspace_id, zone, version) else 0)
    fresh = await repository.read_settings(session)
    if fresh is None:
        raise ProblemError(NOT_FOUND)
    return Answer(200, view(fresh, context, admin), {"ETag": etag(fresh.version)})


# J6's rules: each field against its capability, one write for all, the zone through the definer.
