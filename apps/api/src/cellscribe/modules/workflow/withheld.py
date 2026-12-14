from cellscribe.core.access.checks import role_list_text
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.modules.workflow.schemas import WithheldAction

TEXTS = {
    "assigned_elsewhere": "This waits for another approver.",
    "superseded": "A newer analysis replaced this item.",
    "figure_held": "A figure is held back, so it cannot be approved.",
    "author_cannot_approve": "You asked for this change, so someone else decides.",
}


def withheld(action: str, code: str) -> WithheldAction:
    if code not in TEXTS:
        raise ValueError(code)
    return WithheldAction.model_validate(
        {"action": action, "code": code, "reason": TEXTS[code], "required_roles": []}
    )


def missing_capability(action: str, capability: Capability) -> WithheldAction:
    roles = required_roles_text(capability)
    reason = f"{role_list_text(roles)} can decide this."
    return WithheldAction.model_validate(
        {"action": action, "code": "missing_capability", "reason": reason, "required_roles": list(roles)}
    )


# Withheld actions of an approval: the code, its words and, for a missing capability, the roles that may.
