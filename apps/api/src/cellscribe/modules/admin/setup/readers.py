from datetime import datetime

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.composed_parts import Part, compose_part
from cellscribe.modules.admin.library import repository as library
from cellscribe.modules.admin.setup.schemas import Facts, SetupMailbox
from cellscribe.modules.intake.mailboxes.service import list_mailboxes
from cellscribe.modules.intake.sources.service import list_sources
from cellscribe.modules.normalisation.day_reads import list_loads

PAGE = 50


async def _sources(context: WorkspaceContext) -> bool:
    page = await list_sources(context, None, PAGE)
    return any(each.last_file is not None for each in page.data)


async def _mailbox(context: WorkspaceContext) -> tuple[SetupMailbox | None, bool]:
    page = await list_mailboxes(context, None, PAGE)
    found = [each for each in page.data if each.kind == "routing"] or page.data
    if not found:
        return None, False
    first = found[0]
    live = first.state == "connected"
    shown = SetupMailbox(
        address=first.address,
        state="connected" if live else "disconnected",
        last_received_at=first.last_received_at,
        disconnected_at=None if live else first.state_since,
    )
    return shown, live


async def _loads(context: WorkspaceContext) -> tuple[datetime | None, Facts]:
    page = await list_loads(context, None, PAGE)
    if not page.data:
        return None, Facts(has_file=False, has_health=False)
    earliest = min(each.arrived_at for each in page.data)
    health = [each for each in page.data if each.health_score is not None]
    newest = health[0] if health else page.data[0]
    return earliest, Facts(has_file=True, has_health=bool(health), health_load=newest.id)


async def _actions(context: WorkspaceContext) -> bool:
    async with context.transaction() as session:
        return await library.count_offered(session) > 0


async def read_facts(context: WorkspaceContext, trace_id: str) -> tuple[Facts, set[str]]:
    sources = await compose_part("sources", lambda: _sources(context), trace_id)
    mailbox = await compose_part("mailbox", lambda: _mailbox(context), trace_id)
    loads = await compose_part("loads", lambda: _loads(context), trace_id)
    actions = await compose_part("actions", lambda: _actions(context), trace_id)
    missing = _missing(sources, mailbox, loads, actions)
    shown, live = mailbox.value if mailbox.value is not None else (None, False)
    arrived, loaded = loads.value if loads.value is not None else (None, Facts())
    facts = Facts(
        connected=None if sources.value is None and mailbox.value is None else bool(sources.value) or live,
        first_file_at=arrived,
        has_file=loaded.has_file,
        health_load=loaded.health_load,
        has_health=loaded.has_health,
        has_actions=actions.value,
        mailbox=shown,
        mailbox_read=mailbox.value is not None,
    )
    return facts, missing


def _missing(
    sources: Part[bool], mailbox: Part[object], loads: Part[object], actions: Part[bool]
) -> set[str]:
    missing = {"schedule", "schedules", "invite_team"}
    if sources.value is None and mailbox.value is None:
        missing.add("connect_data")
    if mailbox.value is None:
        missing.add("mailbox")
    if loads.value is None:
        missing |= {"first_file", "data_health"}
    if actions.value is None:
        missing.add("action_library")
    return missing


# The setup parts, each read within 2 s through the owning module; a part that fails is named as missing.
