from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import workspace_capabilities
from cellscribe.core.authz.roles import Role
from cellscribe.modules.workflow import repository
from cellscribe.modules.workflow.reasons import RULES
from cellscribe.modules.workflow.repository import ApprovalRow
from cellscribe.modules.workflow.schemas import WithheldAction
from cellscribe.modules.workflow.subjects import SubjectInfo
from cellscribe.modules.workflow.withheld import missing_capability, withheld

ACTIONS = ("approve", "reject")


@dataclass(frozen=True)
class People:
    roles: dict[UUID, Role]
    named: dict[str, frozenset[UUID]]

    def holders(self, capability: Capability) -> frozenset[UUID]:
        return frozenset(
            user for user, role in self.roles.items() if capability in workspace_capabilities(role)
        )

    def pool(self, subject_type: str) -> frozenset[UUID]:
        every = self.holders(RULES[subject_type].capability)
        if subject_type == "complaint_reply":
            named = self.named.get(subject_type, frozenset()) & every
            return named or frozenset(u for u in every if self.roles[u] is Role.MANAGER)
        named = self.named.get(subject_type, frozenset()) & every
        return named or every


async def load_people(session: AsyncSession) -> People:
    roles = {user: Role(role) for user, role in (await repository.roles(session)).items()}
    return People(roles, await repository.named(session))


@dataclass(frozen=True)
class Standing:
    allowed: list[str]
    withheld: list[WithheldAction]


def standing(
    row: ApprovalRow, info: SubjectInfo, people: People, caller: UUID, held: frozenset[Capability]
) -> Standing:
    if row.status != "pending" or (row.expires_at is not None and row.expires_at <= datetime.now(UTC)):
        return Standing([], [])
    capability = RULES[row.subject_type].capability
    if capability not in held:
        return Standing([], [missing_capability(each, capability) for each in ACTIONS])
    code = refusal(row, info, people, caller)
    blocked = dict.fromkeys(ACTIONS, code) if code else {}
    held_back = info.number_check.held_back if info.number_check else 0
    if code is None and held_back > 0:
        blocked["approve"] = "figure_held"
    return Standing(
        [each for each in ACTIONS if each not in blocked],
        [withheld(action, why) for action, why in blocked.items()],
    )


def refusal(row: ApprovalRow, info: SubjectInfo, people: People, caller: UUID) -> str | None:
    if info.superseded:
        return "superseded"
    if row.subject_type == "recipient_list_change" and row.requested_by == caller:
        return "author_cannot_approve"
    if caller not in people.pool(row.subject_type):
        return "assigned_elsewhere"
    return None


# Who may decide an approval: the pool of named holders, then the withheld actions in the order of B65.
