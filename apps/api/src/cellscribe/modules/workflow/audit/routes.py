from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse, StreamingResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.modules.workflow.audit import export, reads, verify
from cellscribe.modules.workflow.audit.schemas import AuditChain, AuditEntryPage, AuditEventDetail, Filters

router = APIRouter(tags=["audit"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.AUDIT_READ))]
Verifier = Annotated[WorkspaceContext, Depends(require(Capability.AUDIT_VERIFY))]


def filters(
    actor: Annotated[str | None, Query(max_length=42, description="Whose events.")] = None,
    kind: Annotated[str | None, Query(description="One of the seven kinds.")] = None,
    since: Annotated[date | None, Query(description="The first day, in the workspace's zone.")] = None,
    until: Annotated[date | None, Query(description="The last day, in the workspace's zone.")] = None,
) -> Filters:
    return Filters(actor=actor, kind=kind, since=since, until=until)


Found = Annotated[Filters, Depends(filters)]


@router.get(
    "/audit",
    operation_id="listAuditEntries",
    response_model=AuditEntryPage,
    summary="List audit entries, newest first",
    description="Filtered by actor, kind and days, paged on seq. Reading writes no event. Needs audit.read.",
)
async def list_entries(
    context: Reader,
    found: Found,
    limit: Annotated[int, Query(ge=1, le=200, description="How many entries a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> AuditEntryPage:
    async with context.transaction() as session:
        return await reads.entries(session, context, found, cursor, limit)


@router.get(
    "/audit/chain",
    operation_id="getAuditChain",
    response_model=AuditChain,
    summary="Read the audit chain's summary and last check",
    description="Its span, retention and the last check, by a person or the nightly run. Needs audit.read.",
)
async def get_chain(context: Reader) -> AuditChain:
    async with context.transaction() as session:
        return await reads.chain(session, context)


@router.post(
    "/audit/verify",
    operation_id="verifyAuditChain",
    status_code=202,
    summary="Check the audit chain",
    description="A job. 409 while one runs; 429 within ten minutes of the last. Needs audit.verify.",
)
async def verify_chain(context: Verifier, asked: Annotated[RequestKey, Depends(request_key)]) -> JSONResponse:
    return await verify.verify(context, asked)


@router.get(
    "/audit/export",
    operation_id="exportAuditEvents",
    summary="Export the audit events that match the filters as CSV",
    description="Up to 10,000 rows, else 422. No detail or text. Writes audit.exported. Needs audit.read.",
)
async def export_events(context: Reader, found: Found) -> StreamingResponse:
    return await export.export(context, found)


@router.get(
    "/audit/{seq}",
    operation_id="getAuditEvent",
    response_model=AuditEventDetail,
    summary="Read one audit event in full",
    description="The event with its details and chain hashes. An unknown seq answers 404. Needs audit.read.",
)
async def get_event(
    context: Reader, seq: Annotated[int, Path(ge=1, description="The event's place on the chain.")]
) -> AuditEventDetail:
    async with context.transaction() as session:
        return await reads.one_event(session, context, seq)


# The audit routes of J14 and F3: the log, the chain, its check, the CSV export and one event, in that order.
