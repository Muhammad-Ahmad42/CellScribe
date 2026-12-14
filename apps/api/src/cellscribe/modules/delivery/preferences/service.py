from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.roles import Role
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.delivery.preferences import repository
from cellscribe.modules.delivery.preferences.schemas import (
    KIND_ORDER,
    Channels,
    EventKind,
    NotificationPreference,
    NotificationPreferences,
    NotificationPreferencesUpdate,
)

LOCKED: EventKind = "service_alert"


def offered(context: WorkspaceContext) -> list[EventKind]:
    admin = context.role is Role.WORKSPACE_ADMIN
    return [kind for kind in KIND_ORDER if kind != LOCKED or admin]


def view(context: WorkspaceContext, stored: dict[str, bool]) -> NotificationPreferences:
    rows = [
        NotificationPreference(
            event_kind=kind,
            channels=Channels(email=True if kind == LOCKED else stored.get(kind, True)),
            locked=kind == LOCKED,
        )
        for kind in offered(context)
    ]
    return NotificationPreferences(workspace_id=context.workspace_id, preferences=rows)


async def read_preferences(context: WorkspaceContext) -> NotificationPreferences:
    async with context.transaction() as session:
        stored = await repository.read_choices(session)
    return view(context, stored)


def _checked(context: WorkspaceContext, body: NotificationPreferencesUpdate) -> dict[str, bool]:
    allowed = set(offered(context))
    chosen: dict[str, bool] = {}
    for index, item in enumerate(body.preferences):
        pointer = f"/preferences/{index}/event_kind"
        if item.event_kind not in allowed:
            detail = "You cannot choose this event."
            raise ProblemError(VALIDATION, detail, [FieldError(pointer=pointer, detail=detail)])
        if item.event_kind in chosen:
            detail = "Send each event once."
            raise ProblemError(VALIDATION, detail, [FieldError(pointer=pointer, detail=detail)])
        chosen[item.event_kind] = True if item.event_kind == LOCKED else item.channels.email
    return chosen


async def replace_preferences(
    session: AsyncSession, context: WorkspaceContext, body: NotificationPreferencesUpdate
) -> Answer:
    chosen = _checked(context, body)
    await repository.save_choices(session, chosen)
    await repository.audit(session, str(context.user_id), {"event_kinds": sorted(chosen)})
    return Answer(200, view(context, await repository.read_choices(session)))


# J2's rules: a person's own choices, service alerts for workspace admins only and always on.
