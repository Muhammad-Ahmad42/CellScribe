from collections.abc import Sequence

from cellscribe.core.access.checks import role_list_text
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.runs.schemas import ActionName, WithheldAction
from cellscribe.modules.analysis.runs.texts import (
    NOT_ALLOWED_TO_RETRY,
    NOT_ALLOWED_TO_START,
    NOT_ALLOWED_TO_STOP,
)
from cellscribe.modules.analysis.schemas import RunState

REASONS = {"start": NOT_ALLOWED_TO_START, "cancel": NOT_ALLOWED_TO_STOP, "retry": NOT_ALLOWED_TO_RETRY}


def withheld(actions: Sequence[str]) -> list[WithheldAction]:
    roles = list(required_roles_text(Capability.ANALYSES_RUN))
    detail = f"{role_list_text(tuple(roles))} can start, stop and retry analyses."
    return [
        WithheldAction(
            action=name, code="missing_capability", reason=REASONS.get(name, detail), required_roles=roles
        )
        for name in actions
    ]


def offered(row: RunRow, state: RunState, dead: bool, unreadable: bool) -> list[ActionName]:
    if state in ("queued", "running"):
        return ["cancel"]
    if state == "failed" and dead:
        return ["cancel", "retry"]
    if state == "failed" and row.job_id is not None and not unreadable:
        return ["retry"]
    return []


def split_actions(
    wanted: Sequence[ActionName], can_run: bool
) -> tuple[list[ActionName], list[WithheldAction]]:
    if can_run:
        return list(wanted), []
    return [], withheld(wanted)


# The actions a run offers now, kept for a caller with analyses.run and withheld, with roles, otherwise.
