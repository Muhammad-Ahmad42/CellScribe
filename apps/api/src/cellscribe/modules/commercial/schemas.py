from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.admin.schemas import ContractModel
from cellscribe.modules.admin.settings.withheld import WithheldAction

ID_PATTERN = r"^[a-z0-9]+(?:_[a-z0-9]+)*$"
PERIOD_PATTERN = r"^[0-9]{4}-(?:0[1-9]|1[0-2])$"


class Price(ContractModel):
    amount: float = Field(ge=0)
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    per: Literal["cell_month", "month", "year"]


class PendingPlanChange(ContractModel):
    plan_name: str = Field(min_length=1)
    takes_effect_at: datetime


class PlanOffer(ContractModel):
    id: str = Field(pattern=ID_PATTERN)
    name: str = Field(min_length=1)
    price: Price
    cell_limit: int | None = Field(ge=0)
    takes_effect_at: datetime


class PaymentMethod(ContractModel):
    brand: str = Field(min_length=1)
    last4: str = Field(pattern=r"^[0-9]{4}$")
    exp_month: int = Field(ge=1, le=12)
    exp_year: int = Field(ge=2000)


class Plan(ContractModel):
    id: str = Field(pattern=ID_PATTERN)
    name: str = Field(min_length=1)
    kind: Literal["pilot", "subscription", "invoice"]
    price: Price | None


class BillingPeriod(ContractModel):
    start: datetime
    end: datetime


class PlanLimit(ContractModel):
    id: str = Field(pattern=ID_PATTERN)
    label: str = Field(min_length=1)
    used: int | None = Field(ge=0)
    limit: int | None = Field(ge=0)
    unit: Literal["cells", "workspaces", "feature"]


class Subscription(ContractModel):
    plan: Plan
    status: Literal["active", "pilot", "past_due", "cancelled"]
    period: BillingPeriod
    renews_at: datetime | None
    pilot_ends_at: datetime | None
    limits: list[PlanLimit]
    pending_change: PendingPlanChange | None
    available_plans: list[PlanOffer]
    payment_method: PaymentMethod | None


class SubscriptionRead(ContractModel):
    subscription: Subscription | None
    allowed_actions: list[Literal["change_plan", "update_card", "download_invoices"]]
    withheld_actions: list[WithheldAction]


class PlanChangeRequest(ContractModel):
    plan_id: str = Field(pattern=ID_PATTERN, max_length=64)


class MissingReason(ContractModel):
    code: Literal["not_counted"]
    text: str = Field(min_length=1)


class UsageRow(ContractModel):
    workspace_id: UUID
    workspace_name: str = Field(min_length=1)
    active_cells: int | None = Field(ge=0)
    reports: int | None = Field(ge=0)
    model_tokens: int | None = Field(ge=0)
    missing_reason: MissingReason | None


class UsageTotals(ContractModel):
    active_cells: int = Field(ge=0)
    reports: int = Field(ge=0)
    model_tokens: int = Field(ge=0)


class UsageReport(ContractModel):
    period: str = Field(pattern=PERIOD_PATTERN)
    periods: list[str]
    data: list[UsageRow]
    totals: UsageTotals
    complete: bool
    counted_to: date | None


class Invoice(ContractModel):
    id: UUID
    number: str = Field(min_length=1)
    issued_at: datetime
    amount: float = Field(ge=0)
    currency: str = Field(pattern=r"^[A-Z]{3}$")


class InvoicePage(ContractModel):
    data: list[Invoice]
    next_cursor: str | None


# J18's shapes: the plan card, usage by workspace and the invoice page, as the contract fixes them.
