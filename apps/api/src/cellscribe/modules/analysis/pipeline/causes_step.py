from collections import Counter
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.engine.constants import CAUSES_KEPT
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.pipeline.outcome import StepOutcome
from cellscribe.modules.analysis.store import episodes, issues


async def find_causes(session: AsyncSession, run: RunRow) -> StepOutcome:
    await issues.trim_causes(session, run.id, CAUSES_KEPT)
    rows = await issues.issues_of(session, run.id)
    tops = {each.issue_id: each for each in await issues.causes_of(session, run.id) if each.rank == 1}
    by_group: dict[UUID, list[UUID]] = {}
    for each in rows:
        if each.group_id is not None and each.id in tops:
            by_group.setdefault(each.group_id, []).append(each.id)
    for group, members in by_group.items():
        code = Counter(tops[each].code for each in members).most_common(1)[0][0]
        chances = [tops[each].probability for each in members if tops[each].code == code]
        await episodes.set_group_cause(session, group, code, round(100 * sum(chances) / len(chances)))
    return StepOutcome()


# The find_causes step: keep each issue's three likeliest causes and name each group's shared cause.
