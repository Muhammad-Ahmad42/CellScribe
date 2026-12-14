from typing import Literal, cast

from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.ai.schemas import WithheldAction
from cellscribe.modules.workflow.service import Approval

Code = Literal["missing_capability", "superseded", "figure_held"]
EDIT_ACTIONS = ("edit", "select_actions")
DECIDE_ACTIONS = ("approve", "reject")
NO_CAPABILITY = "Your role can't do this."
HELD = "A figure doesn't match its source rows."
REPLACED = "A newer analysis replaced this issue."
OPEN_STATES = frozenset({"waiting"})


def withheld(action: str, code: str, reason: str) -> WithheldAction:
    return WithheldAction(action=action, code=cast(Code, code), reason=reason, required_roles=[])


def allowed_and_withheld(
    state: str, held: bool, superseded: bool, capabilities: frozenset[Capability]
) -> tuple[list[str], list[WithheldAction]]:
    if state not in OPEN_STATES:
        return [], []
    every = (*EDIT_ACTIONS, *DECIDE_ACTIONS)
    if superseded:
        return [], [withheld(each, "superseded", REPLACED) for each in every]
    allowed: list[str] = []
    out: list[WithheldAction] = []
    for each in every:
        needed = Capability.NOTES_EDIT if each in EDIT_ACTIONS else Capability.NOTES_APPROVE
        if needed not in capabilities:
            out.append(withheld(each, "missing_capability", NO_CAPABILITY))
        elif each == "approve" and held:
            out.append(withheld(each, "figure_held", HELD))
        else:
            allowed.append(each)
    return allowed, out


def with_approval(
    allowed: list[str], out: list[WithheldAction], approval: Approval
) -> tuple[list[str], list[WithheldAction]]:
    edits = [each for each in allowed if each not in DECIDE_ACTIONS]
    kept = [each for each in out if each.action not in DECIDE_ACTIONS]
    decide = [WithheldAction.model_validate(each.model_dump()) for each in approval.withheld_actions]
    return [*edits, *approval.allowed_actions], [*kept, *decide]


# What the caller may do with a note now, and why each other action is withheld.
