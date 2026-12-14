from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.intake.quarantine.checks import is_infected, sender_authenticated
from cellscribe.modules.intake.quarantine.repository import AttachmentRow, HoldRow
from cellscribe.modules.intake.quarantine.scanned import is_unscanned
from cellscribe.modules.intake.quarantine.schemas import Action
from cellscribe.modules.intake.rules.shared import WithheldAction, missing_capability

INFECTED_TEXT = "An attachment failed the virus scan, so this email can't be released."
UNSCANNED_TEXT = "Some of this email was never scanned for viruses, so it can't be released."
UNTRUSTED_TEXT = "This email failed authentication, so its sender can't be trusted."
NEEDS: tuple[tuple[Action, Capability, str], ...] = (
    ("release", Capability.QUARANTINE_RELEASE, "release held emails"),
    ("delete", Capability.QUARANTINE_DELETE, "delete held emails"),
    ("allow_sender", Capability.AGENT_SETTINGS_MANAGE, "change the allowlist"),
)


def _withheld_by_state(
    action: str, row: HoldRow, files: list[AttachmentRow], listed: bool
) -> tuple[bool, WithheldAction | None]:
    if action == "release" and is_infected(row, files):
        found = WithheldAction(
            action="release", code="infected_attachment", reason=INFECTED_TEXT, required_roles=[]
        )
        return False, found
    if action == "release" and is_unscanned(row, files):
        found = WithheldAction(
            action="release", code="quarantine_not_scanned", reason=UNSCANNED_TEXT, required_roles=[]
        )
        return False, found
    if action == "allow_sender":
        if listed:
            return False, None
        if not sender_authenticated(row):
            found = WithheldAction(
                action="allow_sender",
                code="sender_not_authenticated",
                reason=UNTRUSTED_TEXT,
                required_roles=[],
            )
            return False, found
    return True, None


def actions_for(
    row: HoldRow, files: list[AttachmentRow], held: frozenset[Capability], listed: bool
) -> tuple[list[Action], list[WithheldAction]]:
    if row.released_at is not None:
        return [], []
    allowed: list[Action] = []
    withheld: list[WithheldAction] = []
    for action, capability, what in NEEDS:
        if capability not in held:
            withheld.append(missing_capability(action, capability, what))
            continue
        usable, why = _withheld_by_state(action, row, files, listed)
        if usable:
            allowed.append(action)
        elif why is not None:
            withheld.append(why)
    return allowed, withheld


# What the caller may do with a held email: each action allowed, or withheld with its reason.
