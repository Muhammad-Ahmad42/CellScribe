from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Request

from cellscribe.core.access.organisation import OrganisationContext, require_organisation
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.releases import FlagName
from cellscribe.modules.commercial import install, licence, service, usage
from cellscribe.modules.commercial.schemas import (
    InvoicePage,
    PlanChangeRequest,
    SubscriptionRead,
    UsageReport,
)

router = APIRouter(prefix="/v1/organisations/{organisationId}", tags=["organisations"])
PLANS = FlagName.PLANS_AND_LICENCE


def held(capability: Capability) -> object:
    return Depends(require_organisation(capability, release=PLANS))


Usage = Annotated[OrganisationContext, held(Capability.USAGE_READ)]
Billing = Annotated[OrganisationContext, held(Capability.BILLING_MANAGE)]
LicenceRead = Annotated[OrganisationContext, held(Capability.LICENCE_READ)]
LicenceManage = Annotated[OrganisationContext, held(Capability.LICENCE_MANAGE)]
Asked = Annotated[RequestKey, Depends(request_key)]


@router.get(
    "/subscription",
    operation_id="getSubscription",
    response_model=SubscriptionRead,
    summary="Get the organisation's plan, limits and card (V1)",
    description="Reads the commercial tables. No card is shown until a payment provider is connected.",
)
async def get_subscription(context: Usage) -> SubscriptionRead:
    return await service.read_subscription(context)


@router.post(
    "/subscription/change",
    operation_id="changePlan",
    summary="Request a plan change (V1)",
    description="Answers 503 while no payment provider is connected (J18-Q1); nothing changes.",
)
async def change_plan(context: Billing, body: PlanChangeRequest, asked: Asked) -> None:
    raise service.not_configured()


@router.post(
    "/payment-method/session",
    operation_id="startPaymentSession",
    status_code=201,
    summary="Open the payment provider's page to update the card (V1)",
    description="Answers 503 while no payment provider is connected (J18-Q1).",
)
async def start_payment_session(context: Billing, asked: Asked) -> None:
    raise service.not_configured()


@router.get(
    "/usage",
    operation_id="getUsage",
    response_model=UsageReport,
    summary="Get a month's usage by workspace (V1)",
    description="Counted from the daily usage rows; a workspace with none shows null with its reason.",
)
async def get_usage(
    context: Usage,
    period: Annotated[
        str | None, Query(pattern=r"^[0-9]{4}-(?:0[1-9]|1[0-2])$", description="The month, YYYY-MM.")
    ] = None,
) -> UsageReport:
    return await usage.read_usage(context, period)


@router.get(
    "/invoices",
    operation_id="listInvoices",
    response_model=InvoicePage,
    summary="List the organisation's invoices (V1)",
    description="Empty until a payment provider issues invoices.",
)
async def list_invoices(
    context: Usage,
    limit: Annotated[int, Query(ge=1, le=200, description="How many invoices a page holds.")] = 50,
    cursor: Annotated[str | None, Query(min_length=1, description="The next_cursor before.")] = None,
) -> InvoicePage:
    return await service.list_invoices()


@router.get(
    "/invoices/{invoiceId}/download",
    operation_id="downloadInvoice",
    summary="Download an invoice as PDF (V1)",
    description="Answers 404 until a payment provider issues invoices.",
)
async def download_invoice(context: Billing, invoice_id: Annotated[UUID, Path(alias="invoiceId")]) -> None:
    await service.download_invoice()


@router.get(
    "/licence",
    operation_id="getLicence",
    response_model=licence.LicenceRead,
    summary="Get the licence in force (V1)",
    description="Read from the signed file the install holds; null when there is none.",
)
async def get_licence(context: LicenceRead) -> licence.LicenceRead:
    return licence.read_view(context)


@router.post(
    "/licence",
    operation_id="installLicence",
    status_code=201,
    response_model=licence.LicenceRead,
    summary="Install a new licence file (V1)",
    description=(
        "Checks size, type, signature, organisation and age, then replaces the file and keeps the old one. "
        "Writes licence.installed on the organisation's chain."
    ),
)
async def install_licence(context: LicenceManage, request: Request) -> licence.LicenceRead:
    raw = await install.receive(request)
    async with context.transaction() as session:
        return await install.install(context, session, raw)


# J18 and J19's routes: the plan card, usage, invoices, and the licence read and install.
