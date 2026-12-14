from datetime import UTC, date, datetime, timedelta

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.admin.platform.org_workspaces import OrganisationWorkspace, organisation_workspaces
from cellscribe.modules.commercial import repository
from cellscribe.modules.commercial.repository import MonthRow
from cellscribe.modules.commercial.schemas import MissingReason, UsageReport, UsageRow, UsageTotals

NOT_COUNTED = MissingReason(code="not_counted", text="Not counted yet")


def month_bounds(period: str) -> tuple[date, date]:
    year, month = int(period[:4]), int(period[5:])
    first = date(year, month, 1)
    after = date(year + (month == 12), month % 12 + 1, 1)
    return first, after


def usage_row(space: OrganisationWorkspace, found: MonthRow | None) -> UsageRow:
    if found is None:
        return UsageRow(
            workspace_id=space.id,
            workspace_name=space.name,
            active_cells=None,
            reports=None,
            model_tokens=None,
            missing_reason=NOT_COUNTED,
        )
    return UsageRow(
        workspace_id=space.id,
        workspace_name=space.name,
        active_cells=found.active_cells,
        reports=found.reports,
        model_tokens=found.model_tokens,
        missing_reason=None,
    )


async def counted_in(
    context: OrganisationContext, space: OrganisationWorkspace, first: date, after: date
) -> tuple[MonthRow | None, list[str]]:
    async with open_transaction(context.sessions, workspace_id=space.id, user_id=context.user_id) as session:
        return await repository.month(session, space.id, first, after), await repository.periods(session)


def is_complete(found: list[MonthRow | None], counted_to: date | None, after: date, today: date) -> bool:
    if counted_to is None or any(each is None for each in found):
        return False
    return counted_to >= min(today - timedelta(days=1), after - timedelta(days=1))


async def read_usage(context: OrganisationContext, period: str | None) -> UsageReport:
    today = datetime.now(UTC).date()
    chosen = period or today.strftime("%Y-%m")
    first, after = month_bounds(chosen)
    async with context.transaction() as session:
        spaces = await organisation_workspaces(session, context.organisation_id)
    found: list[MonthRow | None] = []
    months = {today.strftime("%Y-%m"), chosen}
    for space in spaces:
        row, listed = await counted_in(context, space, first, after)
        found.append(row)
        months.update(listed)
    present = [each for each in found if each is not None]
    counted_to = max((each.last_day for each in present), default=None)
    totals = UsageTotals(
        active_cells=sum(each.active_cells for each in present),
        reports=sum(each.reports for each in present),
        model_tokens=sum(each.model_tokens for each in present),
    )
    return UsageReport(
        period=chosen,
        periods=sorted(months, reverse=True),
        data=[usage_row(space, row) for space, row in zip(spaces, found, strict=True)],
        totals=totals,
        complete=is_complete(found, counted_to, after, today),
        counted_to=counted_to,
    )


async def latest_cells(context: OrganisationContext, spaces: list[OrganisationWorkspace]) -> int | None:
    figures: list[int] = []
    for space in spaces:
        async with open_transaction(
            context.sessions, workspace_id=space.id, user_id=context.user_id
        ) as session:
            figure = await repository.latest_cells(session)
        if figure is not None:
            figures.append(figure)
    return sum(figures) if figures else None


# J18's usage: each workspace counted for a month; a missing figure is null with a reason.
