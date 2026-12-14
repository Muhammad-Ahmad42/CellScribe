from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.grants import GRANTS
from cellscribe.core.authz.roles import role_text
from cellscribe.modules.intake.sources.schemas import SourceAction, WithheldAction

NOT_ALLOWED = "Your role can't change this source."
NOTHING_SENT = "Send a first report to the address, then test it."
NOTHING_UPLOADED = "Upload a file first."


def manage_roles() -> list[str]:
    roles = GRANTS[Capability.SOURCES_MANAGE].roles
    return sorted(role_text(role) for role in roles)


def offered(kind: str, paused: bool) -> list[SourceAction]:
    if kind == "upload":
        return ["test"]
    return ["test", "resume" if paused else "pause", "set_usual_arrival"]


def actions_for(
    kind: str, paused: bool, has_file: bool, can_manage: bool
) -> tuple[list[SourceAction], list[WithheldAction]]:
    wanted = offered(kind, paused)
    if not can_manage:
        roles = manage_roles()
        return [], [
            WithheldAction(action=a, code="missing_capability", reason=NOT_ALLOWED, required_roles=roles)
            for a in wanted
        ]
    if has_file:
        return wanted, []
    reason = NOTHING_SENT if kind == "mailbox" else NOTHING_UPLOADED
    held = [WithheldAction(action="test", code="nothing_arrived", reason=reason, required_roles=[])]
    return [action for action in wanted if action != "test"], held


# The actions a source offers its caller, and the withheld ones with their reasons (J7 §7).
