import logging
from uuid import UUID

from sqlalchemy import text

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.admin.settings.errors import BadPayloadError

logger = logging.getLogger("cellscribe.admin")

ZONE_SWITCH = "zone_switch"
APPLY = text("SELECT core.apply_current_zone()")


async def zone_switch(context: JobContext) -> None:
    found = context.payload.get("workspace_id")
    try:
        workspace = UUID(str(found))
    except ValueError as error:
        raise BadPayloadError from error
    async with context.transaction() as session:
        moved = await session.scalar(APPLY)
    logger.info("zone switch for workspace %s moved the zone: %s", workspace, bool(moved))


KINDS: tuple[JobKind, ...] = (JobKind(ZONE_SWITCH, "workspace", zone_switch, "Switch the time zone"),)


# The zone switch job: sets the workspace zone from the history at local midnight; a second run is harmless.
