from typing import Literal

from cellscribe.modules.admin.setup.schemas import Facts, SetupStep, StepKey, StepState, Target

SkipAction = Literal["skip", "unskip"]

ORDER: tuple[tuple[StepKey, bool, str], ...] = (
    ("connect_data", True, "settings.dataSources"),
    ("first_file", True, "analyses.uploads"),
    ("data_health", True, "analyses.dataHealth"),
    ("schedule", True, "settings.schedules"),
    ("action_library", False, "settings.actionLibrary"),
    ("invite_team", False, "setup.invitations"),
)
OPTIONAL = frozenset(key for key, required, _ in ORDER if not required)


def _done(key: StepKey, facts: Facts) -> bool | None:
    return {
        "connect_data": facts.connected,
        "first_file": facts.has_file,
        "data_health": facts.has_health,
        "schedule": None,
        "action_library": facts.has_actions,
        "invite_team": None,
    }[key]


def _state(key: StepKey, facts: Facts, skipped: bool, missing: set[str]) -> StepState:
    if skipped and key in OPTIONAL:
        return "skipped"
    if key in missing:
        return "unknown"
    return "done" if _done(key, facts) else "to_do"


def _target(key: StepKey, nav: str, workspace: str, facts: Facts) -> Target | None:
    params = {"workspaceId": workspace}
    if key == "data_health":
        if facts.health_load is None:
            return None
        params["loadId"] = str(facts.health_load)
    return Target(nav_id=nav, params=params)


def build_steps(
    workspace: str, facts: Facts, skips: set[str], missing: set[str], can_skip: bool
) -> list[SetupStep]:
    steps: list[SetupStep] = []
    for key, required, nav in ORDER:
        skipped = key in skips and not required
        state = _state(key, facts, skipped, missing)
        allowed: list[SkipAction] = []
        if can_skip and not required:
            allowed = ["unskip"] if skipped else ["skip"]
        steps.append(
            SetupStep(
                key=key,
                required=required,
                state=state,
                done_at=facts.first_file_at if key == "first_file" and state == "done" else None,
                skipped_by=None,
                skipped_at=None,
                target=_target(key, nav, workspace, facts),
                allowed_actions=allowed,
                withheld_actions=[],
            )
        )
    return steps


# The checklist's pure part: each step's state from the facts, the skips and the parts that could not be read.
