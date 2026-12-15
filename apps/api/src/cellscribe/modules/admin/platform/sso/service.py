from dataclasses import replace
from datetime import UTC, datetime, timedelta
from typing import Literal
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.etags import IfMatch, etag, require_match, require_updated
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once_as_person
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError, ProblemType
from cellscribe.modules.admin.organisations import repository as organisations
from cellscribe.modules.admin.organisations.shared import WorkspaceRef
from cellscribe.modules.admin.platform import audit, crypt
from cellscribe.modules.admin.platform.sso import domains, provider, repository
from cellscribe.modules.admin.platform.sso.schemas import (
    SsoSettings,
    SsoSettingsUpdate,
    SsoTest,
    SsoTestRequest,
)
from cellscribe.modules.admin.platform.sso.store import MappingRow, ProviderCheck, SsoRecord
from cellscribe.modules.admin.platform.sso.view import ROLE_ORDER, settings_view

SSO_NOT_TESTED = ProblemType("/problems/sso-not-tested", "Test it first", 409)
FRESH_TEST = timedelta(minutes=10)
WORKSPACE_LIMIT = 200


def refusal(pointer: str, detail: str) -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer=pointer, detail=detail)])


async def workspaces_of(session: AsyncSession, organisation_id: UUID) -> list[WorkspaceRef]:
    rows = await organisations.workspaces(session, organisation_id, None, WORKSPACE_LIMIT)
    return [WorkspaceRef(id=row.id, name=row.name) for row in rows]


async def read(context: OrganisationContext) -> SsoSettings:
    async with context.transaction() as session:
        found = await workspaces_of(session, context.organisation_id)
        saved = await repository.read(session, context.organisation_id)
    return settings_view(context.organisation_id, saved, found)


def check_mappings(body: SsoSettingsUpdate, known: list[WorkspaceRef]) -> tuple[MappingRow, ...]:
    ids = {each.id for each in known}
    roles = {role.value for role in ROLE_ORDER}
    for index, each in enumerate(body.mappings):
        if each.role not in roles:
            raise refusal(f"/mappings/{index}/role", "Choose a role from the list.")
        if each.workspace_id not in ids:
            raise refusal(f"/mappings/{index}/workspace_id", "Choose a workspace of this organisation.")
    return tuple(MappingRow(each.group, each.role, each.workspace_id) for each in body.mappings)


def check_enabled(body: SsoSettingsUpdate, saved: SsoRecord) -> None:
    if not body.enabled:
        return
    if not body.provider_url:
        raise refusal("/provider_url", "Enter a full address, like https://login.company.com.")
    if not body.client_id:
        raise refusal("/client_id", "Enter the client ID.")
    if body.client_secret is None and saved.sealed_secret is None:
        raise refusal("/client_secret", "Enter the client secret.")


def require_tested(body: SsoSettingsUpdate, saved: SsoRecord, now: datetime) -> None:
    changed = saved.fingerprint != (body.protocol, body.provider_url or "", body.client_id or "")
    if not body.enabled or not (changed or not saved.enabled):
        return
    found = saved.last_test
    wanted = (body.protocol, body.provider_url or "", body.client_id or "")
    if (
        found is None
        or found.result != "passed"
        or found.fingerprint != wanted
        or now - found.tested_at > FRESH_TEST
    ):
        raise ProblemError(SSO_NOT_TESTED, "Test these settings before you turn company sign-in on.")


def updated(
    saved: SsoRecord, body: SsoSettingsUpdate, mappings: tuple[MappingRow, ...], kept: tuple[str, ...]
) -> SsoRecord:
    sealed = crypt.seal(body.client_secret) if body.client_secret else saved.sealed_secret
    return replace(
        saved,
        enabled=body.enabled,
        protocol=body.protocol,
        provider_url=body.provider_url,
        client_id=body.client_id,
        sealed_secret=sealed,
        domains=kept,
        mappings=mappings,
    )


def change_detail(body: SsoSettingsUpdate, mappings: tuple[MappingRow, ...]) -> dict[str, object]:
    return {
        "enabled": body.enabled,
        "protocol": body.protocol,
        "provider_url": body.provider_url,
        "client_id": body.client_id,
        "mappings": len(mappings),
        "secret_changed": body.client_secret is not None,
    }


async def save(
    context: OrganisationContext, asked: RequestKey, expected: IfMatch, body: SsoSettingsUpdate
) -> JSONResponse:
    if body.provider_url:
        await provider.refuse_private(body.provider_url)
    organisation_id = context.organisation_id

    async def work(session: AsyncSession) -> Answer:
        known = await workspaces_of(session, organisation_id)
        saved = await repository.read(session, organisation_id)
        require_match(expected, saved.version)
        mappings = check_mappings(body, known)
        check_enabled(body, saved)
        require_tested(body, saved, datetime.now(UTC))
        wanted = domains.normal(body.domains)
        await domains.check(session, organisation_id, wanted)
        fresh = updated(saved, body, mappings, wanted)
        version = await repository.save(session, organisation_id, saved.version, fresh)
        require_updated(0 if version is None else 1)
        kept = replace(fresh, version=version or saved.version)
        target = f"core.organisation:{organisation_id}"
        await audit.organisation_event(
            session, organisation_id, "sso.settings_changed", target, change_detail(body, mappings)
        )
        return Answer(200, settings_view(organisation_id, kept, known), {"ETag": etag(kept.version)})

    return await run_once_as_person(context.sessions, context.user_id, asked, work)


async def run_test(context: OrganisationContext, asked: RequestKey, body: SsoTestRequest) -> JSONResponse:
    await provider.refuse_private(body.provider_url)
    reason = await provider.ask(body.protocol, body.provider_url)
    now = datetime.now(UTC).replace(microsecond=0)
    result: Literal["passed", "failed"] = "passed" if reason is None else "failed"
    wanted = (body.protocol, body.provider_url, body.client_id or "")
    check = ProviderCheck(result, now, reason, None, wanted)
    organisation_id = context.organisation_id

    async def work(session: AsyncSession) -> Answer:
        await repository.note_test(session, organisation_id, check)
        target = f"core.organisation:{organisation_id}"
        await audit.organisation_event(session, organisation_id, "sso.tested", target, {"result": result})
        return Answer(200, SsoTest(result=result, tested_at=now, reason=reason, group_count=None))

    return await run_once_as_person(context.sessions, context.user_id, asked, work)


# J5's rules: mappings against the organisation's own workspaces, a fresh passing test before it goes on.
