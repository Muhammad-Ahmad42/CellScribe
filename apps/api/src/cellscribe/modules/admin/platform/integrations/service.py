import json
from datetime import UTC, datetime
from uuid import UUID

import httpx2
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.ids import uuid7
from cellscribe.core.names import name_error, refuse_any
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.admin.platform import audit, crypt, outbound
from cellscribe.modules.admin.platform.integrations import kinds, probe, repository
from cellscribe.modules.admin.platform.integrations.repository import IntegrationRow
from cellscribe.modules.admin.platform.integrations.schemas import (
    Integration,
    IntegrationCreate,
    IntegrationList,
    Status,
)
from cellscribe.modules.admin.settings.withheld import WithheldAction, missing_capability

CONFIG_FIELDS = ("address", "account", "client_id", "channel")
ORDER = {"ticketing": 0, "chat": 1}


def can_manage(context: WorkspaceContext) -> bool:
    return Capability.INTEGRATIONS_MANAGE in context.capabilities


def withheld_test(context: WorkspaceContext) -> list[WithheldAction]:
    if can_manage(context):
        return []
    return [missing_capability("test", Capability.INTEGRATIONS_MANAGE, "test a connection")]


def view(row: IntegrationRow, context: WorkspaceContext) -> Integration:
    spec = kinds.BY_STORED[row.kind]
    failed = row.state == "error"
    tested = row.tested_at
    status: Status = "needs_attention" if failed else ("not_tested" if tested is None else "connected")
    return Integration(
        id=row.id,
        kind=spec.kind,
        category=spec.category,
        name=row.name,
        status=status,
        last_tested_at=tested,
        last_failure=row.last_error if failed else None,
        secret_set=row.secret_enc is not None,
        allowed_actions=["test"] if can_manage(context) else [],
        withheld_actions=withheld_test(context),
    )


async def list_integrations(context: WorkspaceContext) -> IntegrationList:
    async with context.transaction() as session:
        rows = await repository.every(session)
    shown = sorted(
        (view(row, context) for row in rows), key=lambda each: (ORDER[each.category], each.name, str(each.id))
    )
    withheld = (
        []
        if can_manage(context)
        else [missing_capability("connect", Capability.INTEGRATIONS_MANAGE, "connect a system")]
    )
    return IntegrationList(
        data=shown,
        kind_options=kinds.options(),
        allowed_actions=["connect"] if can_manage(context) else [],
        withheld_actions=withheld,
    )


async def check_connect(body: IntegrationCreate) -> kinds.KindSpec:
    spec = kinds.BY_KIND.get(body.kind)
    if spec is None:
        detail = "This kind is not available yet."
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/kind", detail=detail)])
    problems = [name_error("/name", body.name)]
    sent = body.model_dump()
    for each in spec.fields:
        if sent.get(each.key) is None:
            problems.append(FieldError(pointer=f"/{each.key}", detail=f"Enter the {each.label.lower()}."))
    refuse_any(problems)
    if sent.get("address") is not None:
        try:
            await outbound.check_address(str(sent["address"]))
        except outbound.OutboundRefusedError as refused:
            raise ProblemError(
                VALIDATION, errors=[FieldError(pointer="/address", detail=refused.reason)]
            ) from refused
    return spec


async def connect(context: WorkspaceContext, asked: RequestKey, body: IntegrationCreate) -> JSONResponse:
    spec = await check_connect(body)
    sent = body.model_dump()
    config: dict[str, object] = {
        key: sent[key] for key in CONFIG_FIELDS if key in {f.key for f in spec.fields}
    }
    config["last_tested_at"] = None
    sealed = crypt.seal(body.secret) if body.secret else None
    new_id = uuid7()

    async def work(session: AsyncSession) -> Answer:
        values = {"id": new_id, "kind": spec.stored, "name": body.name, "config": config, "secret": sealed}
        if not await repository.insert(session, values):
            detail = "A connection with this name already exists."
            raise ProblemError(VALIDATION, errors=[FieldError(pointer="/name", detail=detail)])
        row = await repository.one(session, new_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        detail_out = {"id": str(new_id), "kind": body.kind, "name": body.name}
        await audit.workspace_event(
            session, "integration.connected", f"core.integration:{new_id}", detail_out
        )
        return Answer(201, view(row, context))

    return await run_once(context, asked, work)


def failure_text(name: str, reason: str) -> str:
    return f"{name} didn't answer. {reason}"[:300]


async def run_probe(row: IntegrationRow, client: httpx2.AsyncClient) -> str | None:
    secret = crypt.unseal(row.secret_enc) if row.secret_enc else None
    spec = kinds.BY_STORED[row.kind]
    return await probe.run(client, spec.kind, row.config, secret)


async def test(context: WorkspaceContext, asked: RequestKey, integration_id: UUID) -> JSONResponse:
    async with context.transaction() as session:
        row = await repository.one(session, integration_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    async with outbound.make_client() as client:
        reason = await run_probe(row, client)
    stamp = datetime.now(UTC).replace(microsecond=0).isoformat()

    async def work(session: AsyncSession) -> Answer:
        failure = None if reason is None else failure_text(row.name, reason)
        state = "connected" if reason is None else "error"
        stamped = json.dumps({"last_tested_at": stamp})
        await repository.record_result(session, row.id, state, failure, stamped)
        fresh = await repository.one(session, row.id)
        if fresh is None:
            raise ProblemError(NOT_FOUND)
        detail = {"id": str(row.id), "result": "passed" if reason is None else "failed"}
        await audit.workspace_event(session, "integration.tested", f"core.integration:{row.id}", detail)
        return Answer(200, view(fresh, context))

    return await run_once(context, asked, work)


# J15's connection rules: fields checked per kind, the secret sealed, tests that never echo the upstream body.
