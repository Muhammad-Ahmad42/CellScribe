from collections.abc import Collection
from uuid import UUID

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text, roles_allowing
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError, ProblemType
from cellscribe.modules.analysis.v1.shared import PersonRef, WithheldAction
from cellscribe.modules.analysis.v1.triage_schemas import (
    EpisodeTriage,
    IssueTriage,
    IssueTriageUpdate,
    TriageAction,
    TriageState,
)
from cellscribe.modules.analysis.v1.triage_store import StateRow

ISSUE_SUPERSEDED = ProblemType("/problems/issue-superseded", "A newer analysis replaced this issue", 409)
OFFERED: dict[TriageState, list[TriageAction]] = {
    "new": ["assign", "watch", "dismiss"],
    "assigned": ["assign", "watch", "dismiss"],
    "watching": ["assign", "unwatch", "dismiss"],
    "dismissed": ["assign", "watch"],
}
NEEDS_TRIAGE = "Triage needs the {roles} role."
REPLACED = "A newer run replaced this one, so it can no longer be triaged."


def assignable_roles() -> set[str]:
    return {role.value for role in roles_allowing(Capability.ISSUES_TRIAGE)}


def _wrong(pointer: str, detail: str) -> FieldError:
    return FieldError(pointer=pointer, detail=detail)


def check_change(change: IssueTriageUpdate, assignable: Collection[UUID]) -> None:
    errors: list[FieldError] = []
    assigned = change.state == "assigned"
    if assigned and change.assignee_id is None:
        errors.append(_wrong("/assignee_id", "Choose who it is assigned to"))
    if not assigned and change.assignee_id is not None:
        errors.append(_wrong("/assignee_id", "Only an assigned issue has an assignee"))
    if assigned and change.assignee_id is not None and change.assignee_id not in assignable:
        errors.append(_wrong("/assignee_id", "Choose someone who can triage issues"))
    dismissed = change.state == "dismissed"
    if dismissed and change.dismiss_reason is None:
        errors.append(_wrong("/dismiss_reason", "Choose why it is dismissed"))
    if not dismissed and change.dismiss_reason is not None:
        errors.append(_wrong("/dismiss_reason", "Only a dismissed issue has a reason"))
    if errors:
        raise ProblemError(VALIDATION, errors=errors)


def standing(
    state: TriageState, *, can: bool, superseded: bool
) -> tuple[list[TriageAction], list[WithheldAction]]:
    offered = OFFERED[state]
    if can and not superseded:
        return list(offered), []
    roles = list(required_roles_text(Capability.ISSUES_TRIAGE))
    if superseded:
        held = [
            WithheldAction(action=a, code="superseded", reason=REPLACED, required_roles=[]) for a in offered
        ]
        return [], held
    reason = NEEDS_TRIAGE.format(roles=" or ".join(roles))
    return [], [
        WithheldAction(action=a, code="missing_capability", reason=reason, required_roles=roles)
        for a in offered
    ]


def view(
    issue_id: UUID, row: StateRow, assignee: PersonRef | None, *, can: bool, superseded: bool = False
) -> IssueTriage:
    allowed, withheld = standing(row.state, can=can, superseded=superseded)
    return IssueTriage(
        issue_id=issue_id,
        state=row.state,
        assignee=assignee if row.state == "assigned" else None,
        dismiss_reason=row.reason if row.state == "dismissed" else None,
        version=row.version,
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


def episode_view(rows: list[StateRow], people: dict[UUID, PersonRef], *, can: bool) -> EpisodeTriage:
    states = {each.state for each in rows}
    owners = {each.owner_id for each in rows}
    state: TriageState = next(iter(states)) if len(states) == 1 else "new"
    one = next(iter(owners)) if len(owners) == 1 and state == "assigned" else None
    allowed, withheld = standing(state, can=can, superseded=False)
    return EpisodeTriage(
        state=state,
        assignee=people.get(one) if one is not None else None,
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


# The triage rules: which writes are valid, what each state offers and the reasons an action is withheld.
