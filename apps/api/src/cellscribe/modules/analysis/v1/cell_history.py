import importlib
from collections.abc import Mapping

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.analysis.results import cursors, texts
from cellscribe.modules.analysis.results.cause_names import cause_names
from cellscribe.modules.analysis.results.names import Lookups, lookups_for
from cellscribe.modules.analysis.v1 import cell_store
from cellscribe.modules.analysis.v1.cell_schemas import CellIssue, CellIssuePage, CellIssueVerdict, RightCause
from cellscribe.modules.analysis.v1.cell_service import refuse_unassigned
from cellscribe.modules.analysis.v1.shared import CauseBrief, PersonRef
from cellscribe.modules.analysis.v1.worklist_rows import cause_state, kpi_ref, missing
from cellscribe.modules.normalisation import service as normalisation


def _cause(row: RowMapping, names: Mapping[str, str]) -> CauseBrief | None:
    code = row["cause_code"]
    if code is None:
        return None
    probability = float(row["probability"])
    return CauseBrief(
        code=code,
        family=texts.family_name(row["cause_family"]),
        name=names.get(code) or texts.humanise(code),
        confidence_pct=texts.confidence_pct(probability),
        confidence_word=texts.confidence_word(probability),
    )


async def _verdict(
    session: AsyncSession, row: RowMapping, names: Mapping[str, str]
) -> CellIssueVerdict | None:
    if row["cause_code"] is None:
        return None
    ai = importlib.import_module("cellscribe.modules.ai.service")
    found = (await ai.latest_cause_labels(session, row["id"])).get(row["cause_code"])
    if found is None:
        return None
    right = found.right_cause_code
    return CellIssueVerdict(
        verdict=found.verdict,
        right_cause=None
        if right is None
        else RightCause(code=right, name=names.get(right) or texts.humanise(right)),
        by=PersonRef(id=found.by_user, name=found.by_name or "Former member"),
        at=found.at,
    )


async def _issue(
    session: AsyncSession, row: RowMapping, look: Lookups, names: Mapping[str, str]
) -> CellIssue:
    return CellIssue(
        id=row["id"],
        day=row["day"],
        kpi=kpi_ref(look, row["slot"]),
        value=row["value"],
        normal=row["baseline"],
        missing_reason=missing(row["value"]),
        cause=_cause(row, names),
        cause_state=cause_state(row["cause_code"], [row]),
        verdict=await _verdict(session, row, names),
        severity=row["severity"],
        state=row["state"],
    )


async def list_cell_issues(
    context: WorkspaceContext, cell_id: int, cursor: str | None, limit: int
) -> CellIssuePage:
    refuse_unassigned(context)
    found = cursors.decode(cursor, {"o"})
    start = 0 if found is None else cursors.whole(found, "o")
    async with context.transaction() as session:
        if await normalisation.cell_full(session, cell_id) is None:
            raise ProblemError(NOT_FOUND)
        rows = list(await cell_store.history(session, cell_id, (None, None), (start, limit + 1)))
        look, names = await lookups_for(session, []), await cause_names(session)
        data = [await _issue(session, each, look, names) for each in rows[:limit]]
    more = cursors.encode({"o": start + limit}) if len(rows) > limit else None
    return CellIssuePage(data=data, next_cursor=more)


# The listCellIssues read: a cell's past issues, newest first, each with its cause, its verdict and its state.
