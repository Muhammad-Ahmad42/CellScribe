from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.grants import GRANTS
from cellscribe.core.authz.roles import role_text
from cellscribe.modules.normalisation.staging import RejectCode

NEW_CELL = "new_cell"
REJECT_TEXT: dict[str, str] = {
    "unknown_cell": "The cell name is missing",
    "bad_date": "The date can't be read",
    "outside_period": "The date is in the future or too old to keep",
    "repeated_row": "The same cell and day appear twice",
}
NEW_CELL_TEXT = "The cell is new and its technology isn't known"
NO_COLUMN = "Row"
MISSING_TEXT = {
    "still_checking": "CellScribe is still checking these files.",
    "file_unreadable": "A file could not be read, so nothing was scored.",
    "not_scored_yet": "These files have not been scored yet.",
}
NOT_ALLOWED = {
    "start": "Your role can't start an analysis.",
    "replace": "Your role can't replace a file.",
    "upload": "Your role can't upload files.",
}
NOT_FAILED = "This file's last load didn't fail, so it can't be loaded again."
STILL_RUNNING = "A load of this file is still running."
NOT_RELOADABLE_TITLE = "Can't load this file again"


def reject_text(code: RejectCode | str, detail: str | None) -> str:
    if code == "unknown_cell" and detail == NEW_CELL:
        return NEW_CELL_TEXT
    return REJECT_TEXT.get(code, REJECT_TEXT["unknown_cell"])


def roles_for(capability: Capability) -> list[str]:
    return sorted(role_text(role) for role in GRANTS[capability].roles)


# Display text for reject reasons, missing scores and withheld actions, and the roles that would allow each.
