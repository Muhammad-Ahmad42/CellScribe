from datetime import datetime
from typing import Literal

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, ProblemError, ProblemType
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.admin.platform.org_workspaces import OrganisationWorkspace, organisation_workspaces
from cellscribe.modules.admin.settings.withheld import WithheldAction, missing_capability
from cellscribe.modules.commercial import plans, repository, usage
from cellscribe.modules.commercial.repository import PlanRow, SubscriptionRow
from cellscribe.modules.commercial.schemas import (
    BillingPeriod,
    InvoicePage,
    Plan,
    PlanLimit,
    PlanOffer,
    Subscription,
    SubscriptionRead,
)

BILLING_NOT_CONFIGURED = ProblemType(
    "/problems/billing-not-configured", "No payment provider is connected yet", 503
)
Action = Literal["change_plan", "update_card", "download_invoices"]
Status = Literal["active", "pilot", "past_due", "cancelled"]
STATUS: dict[str, Status] = {
    "trial": "pilot",
    "active": "active",
    "past_due": "past_due",
    "cancelled": "cancelled",
}


def not_configured() -> ProblemError:
    return ProblemError(BILLING_NOT_CONFIGURED)


def offers(others: list[PlanRow], takes_effect: datetime) -> list[PlanOffer]:
    found = []
    for each in others:
        price = plans.price_of(each.limits)
        if price is not None and plans.ID_PATTERN.fullmatch(each.code):
            cells = plans.whole(each.limits.get("cells"))
            found.append(
                PlanOffer(
                    id=each.code, name=each.name, price=price, cell_limit=cells, takes_effect_at=takes_effect
                )
            )
    return found


def limits_of(
    row: SubscriptionRow, spaces: list[OrganisationWorkspace], cells_used: int | None
) -> list[PlanLimit]:
    cells = PlanLimit(
        id="cells",
        label="Active cells",
        used=cells_used,
        limit=plans.whole(row.limits.get("cells")),
        unit="cells",
    )
    spaces_limit = PlanLimit(
        id="workspaces",
        label="Workspaces",
        used=len(spaces),
        limit=plans.whole(row.limits.get("workspaces")),
        unit="workspaces",
    )
    named = [
        PlanLimit(id=each, label=plans.words(each), used=None, limit=None, unit="feature")
        for each in row.features
        if plans.ID_PATTERN.fullmatch(each)
    ]
    return [cells, spaces_limit, *named]


def subscription_view(
    row: SubscriptionRow,
    others: list[PlanRow],
    spaces: list[OrganisationWorkspace],
    cells_used: int | None,
) -> Subscription:
    trial = row.status == "trial"
    end = plans.term_end(row.term_start, row.term_end)
    return Subscription(
        plan=Plan(
            id=row.code,
            name=row.name,
            kind=plans.kind_of(row.limits, trial),
            price=plans.price_of(row.limits),
        ),
        status=STATUS.get(row.status, "active"),
        period=BillingPeriod(start=plans.at_midnight(row.term_start), end=end),
        renews_at=None if trial or row.term_end is None else end,
        pilot_ends_at=end if trial else None,
        limits=limits_of(row, spaces, cells_used),
        pending_change=None,
        available_plans=offers(others, end),
        payment_method=None,
    )


def actions_for(
    context: OrganisationContext,
) -> tuple[list[Action], list[WithheldAction]]:
    if Capability.BILLING_MANAGE in context.capabilities:
        return ["download_invoices"], []
    return [], [missing_capability("download_invoices", Capability.BILLING_MANAGE, "download invoices")]


async def read_subscription(context: OrganisationContext) -> SubscriptionRead:
    allowed, held = actions_for(context)
    async with context.transaction() as session:
        spaces = await organisation_workspaces(session, context.organisation_id)
    member = next((each for each in spaces if each.is_member), None)
    if member is None:
        return SubscriptionRead(subscription=None, allowed_actions=[], withheld_actions=[])
    async with open_transaction(context.sessions, workspace_id=member.id, user_id=context.user_id) as session:
        row = await repository.subscription(session)
        others = [] if row is None else await repository.other_plans(session, row.code)
    if row is None:
        return SubscriptionRead(subscription=None, allowed_actions=[], withheld_actions=[])
    cells = await usage.latest_cells(context, spaces)
    shown = subscription_view(row, others, spaces, cells)
    return SubscriptionRead(subscription=shown, allowed_actions=allowed, withheld_actions=held)


async def list_invoices() -> InvoicePage:
    return InvoicePage(data=[], next_cursor=None)


async def download_invoice() -> None:
    raise ProblemError(NOT_FOUND)


# J18's plan card from the commercial tables; invoices, plan changes and cards wait for a payment provider.
