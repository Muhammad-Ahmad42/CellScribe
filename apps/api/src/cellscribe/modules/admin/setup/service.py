import secrets

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, require_match, require_updated
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.admin.settings import repository as settings
from cellscribe.modules.admin.setup import readers
from cellscribe.modules.admin.setup.schemas import PartName, Progress, Running, Setup, SetupStepUpdate
from cellscribe.modules.admin.setup.steps import OPTIONAL, ORDER, build_steps

SKIP = text("SELECT core.set_setup_skip(:ws, :step, :skipped, :version)")
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES "
    "(core.current_workspace(), coalesce(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))
KEYS = {key for key, _, _ in ORDER}
PARTS: tuple[PartName, ...] = (
    "connect_data",
    "first_file",
    "data_health",
    "schedule",
    "action_library",
    "invite_team",
    "mailbox",
    "schedules",
)


async def _stored(context: WorkspaceContext) -> tuple[set[str], int]:
    async with context.transaction() as session:
        row = await settings.read_settings(session)
    if row is None:
        raise ProblemError(NOT_FOUND)
    skips = row.settings.get("setup_skips", [])
    return {str(each) for each in skips} if isinstance(skips, list) else set(), row.version


async def read_setup(context: WorkspaceContext) -> Setup:
    skips, version = await _stored(context)
    facts, missing = await readers.read_facts(context, secrets.token_hex(16))
    can_skip = Capability.SETTINGS_MANAGE in context.capabilities
    steps = build_steps(str(context.workspace_id), facts, skips, missing, can_skip)
    done = sum(1 for each in steps if each.state == "done")
    required_done = all(each.state == "done" for each in steps if each.required)
    partial: list[PartName] = [name for name in PARTS if name in missing]
    return Setup(
        steps=steps,
        progress=Progress(done=done, total=len(steps)),
        required_done=required_done,
        running=Running(mailbox=facts.mailbox, schedules=None, first_report_at=None),
        partial=partial,
        withheld_actions=[],
        version=version,
    )


def _refuse(detail: str) -> ProblemError:
    return ProblemError(VALIDATION, detail, [FieldError(pointer="/skipped", detail=detail)])


async def _skip(
    session: AsyncSession, context: WorkspaceContext, step: str, skipped: bool, version: int
) -> None:
    found = await session.scalar(
        SKIP, {"ws": context.workspace_id, "step": step, "skipped": skipped, "version": version}
    )
    require_updated(0 if found is None else 1)
    action = "setup.step_skipped" if skipped else "setup.step_restored"
    await session.execute(AUDIT, {"action": action, "target": f"setup:{step}", "detail": {"step": step}})


async def update_step(
    context: WorkspaceContext, step: str, body: SetupStepUpdate, expected: IfMatch
) -> Setup:
    if step not in KEYS:
        raise ProblemError(NOT_FOUND)
    if step not in OPTIONAL:
        raise _refuse("A required step cannot be skipped.")
    skips, version = await _stored(context)
    require_match(expected, version)
    if (step in skips) != body.skipped:
        async with context.transaction() as session:
            await _skip(session, context, step, body.skipped, version)
    return await read_setup(context)


def tag(found: Setup) -> str:
    return etag(found.version)


# B5 and B7's rules: the setup composed from its parts, and the skip of an optional step.
