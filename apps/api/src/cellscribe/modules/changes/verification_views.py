from collections.abc import Collection
from typing import Literal
from uuid import UUID

from sqlalchemy import RowMapping

from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.changes.common import Acceptance, WithheldAction, person, withheld
from cellscribe.modules.changes.verification_schemas import Computed, Verification

Action = Literal["accept", "rerun"]
REASONS = {"accept": "Your role can't accept verdicts.", "rerun": "Your role can't run verdicts again."}


def actions_for(
    latest: bool, accepted: bool, running: bool, held: Collection[Capability]
) -> tuple[list[Action], list[WithheldAction]]:
    if not latest:
        return [], []
    wanted: list[Action] = []
    if not accepted:
        wanted.append("accept")
    if not running:
        wanted.append("rerun")
    if Capability.VERIFICATIONS_RUN in held:
        return wanted, []
    return [], [withheld(each, Capability.VERIFICATIONS_RUN, REASONS[each]) for each in wanted]


def verification_view(
    row: RowMapping, names: dict[UUID, str], running: bool, held: Collection[Capability]
) -> Verification:
    who = person(names, row["accepted_by"])
    accepted = None if who is None else Acceptance(by=who, at=row["accepted_at"])
    allowed, withheld_actions = actions_for(row["latest"], accepted is not None, running, held)
    computed = Computed.model_validate(row["summary"])
    return Verification.model_validate(
        {
            **dict(computed),
            "id": row["id"],
            "change_id": row["change_id"],
            "verdict": row["verdict"],
            "decided_at": row["computed_at"],
            "latest": row["latest"],
            "accepted": accepted,
            "allowed_actions": allowed,
            "withheld_actions": withheld_actions,
            "version": row["version"],
        }
    )


# One verdict as D10 reads it: the stored comparison, who accepted it, and what the caller may do now.
