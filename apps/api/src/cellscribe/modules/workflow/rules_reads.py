from collections.abc import Awaitable, Callable
from typing import Literal

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.workflow import repository
from cellscribe.modules.workflow.lists import enabled
from cellscribe.modules.workflow.reasons import REASONS, RULES
from cellscribe.modules.workflow.rules import load_people
from cellscribe.modules.workflow.schemas import (
    ApprovalReasons,
    ApprovalRules,
    ReasonGroup,
    ReasonItem,
    RuleRow,
)
from cellscribe.modules.workflow.views import approver_label

Autonomy = Literal["observe", "advise", "act_with_approval"]
AutonomyReader = Callable[[AsyncSession], Awaitable[Autonomy]]


async def observe_only(session: AsyncSession) -> Autonomy:
    return "observe"


class Autonomies:
    reader: AutonomyReader = staticmethod(observe_only)


def set_autonomy_reader(reader: AutonomyReader) -> None:
    Autonomies.reader = staticmethod(reader)


def kinds_of(context: WorkspaceContext) -> list[str]:
    return [name for name in RULES if name in REASONS and enabled(context, name)]


async def approval_rules(session: AsyncSession, context: WorkspaceContext) -> ApprovalRules:
    people, names = await load_people(session), await repository.names(session)
    rows = [
        RuleRow.model_validate(
            {
                "subject_type": name,
                "label": RULES[name].label,
                "approver_label": approver_label(name, people, names),
            }
        )
        for name in kinds_of(context)
    ]
    return ApprovalRules(autonomy=await Autonomies.reader(session), rules=rows)


def approval_reasons(context: WorkspaceContext) -> ApprovalReasons:
    groups = [
        ReasonGroup.model_validate(
            {
                "subject_type": name,
                "reasons": [ReasonItem(code=r.code, chip=r.chip, short=r.short) for r in REASONS[name]],
            }
        )
        for name in kinds_of(context)
    ]
    return ApprovalReasons(data=groups)


# The approval rules card (who approves what, the agent's level) and the reject reasons per type.
