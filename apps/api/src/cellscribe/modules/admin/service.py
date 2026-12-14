from collections.abc import Collection
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.checks import flag_is_on
from cellscribe.core.access.membership import FlagOverrides
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import organisation_capabilities, workspace_capabilities
from cellscribe.core.authz.roles import DEFAULT_LOCALE, Role, role_text
from cellscribe.core.authz.start_route import start_route
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.releases import FLAGS, FlagName, FlagScope
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.admin.repository import MembershipRow, MeRows, OrganisationRow, read_me
from cellscribe.modules.admin.schemas import Me, MeOrganisation, MeSupportGrant, MeUser, MeWorkspace


def in_registry_order(held: Collection[Capability]) -> list[Capability]:
    return [capability for capability in Capability if capability in held]


def flag_map(scope: FlagScope, overrides: FlagOverrides) -> dict[FlagName, bool]:
    return {name: flag_is_on(name, overrides) for name, entry in FLAGS.items() if entry.scope == scope}


def as_json_flags(flags: dict[FlagName, bool]) -> dict[str, bool]:
    return {name.value: enabled for name, enabled in flags.items()}


def organisation_of(row: OrganisationRow, rows: MeRows) -> MeOrganisation:
    overrides = FlagOverrides(organisation=rows.flags.organisation.get(row.id, {}))
    held = organisation_capabilities(is_admin=row.is_admin, in_organisation=True)
    return MeOrganisation(
        id=row.id,
        name=row.name,
        is_admin=row.is_admin,
        capabilities=in_registry_order(held),
        flags=as_json_flags(flag_map("organisation", overrides)),
    )


def workspace_of(row: MembershipRow, rows: MeRows) -> MeWorkspace:
    role = Role(row.role)
    held = workspace_capabilities(role)
    flags = flag_map("workspace", FlagOverrides(workspace=rows.flags.workspace.get(row.workspace_id, {})))
    return MeWorkspace(
        id=row.workspace_id,
        organisation_id=row.organisation_id,
        name=row.name,
        time_zone=row.time_zone,
        role=role_text(role, DEFAULT_LOCALE),
        capabilities=in_registry_order(held),
        assigned_only=role is Role.CARE_AGENT,
        flags=as_json_flags(flags),
        start_route=start_route(row.workspace_id, held, flags),
    )


def assemble_me(rows: MeRows) -> Me:
    if rows.user is None:
        raise ProblemError(NOT_FOUND)
    user = rows.user
    return Me(
        user=MeUser(id=user.id, display_name=user.display_name, email=user.email, locale=user.locale),
        organisations=[organisation_of(row, rows) for row in rows.organisations],
        workspaces=[workspace_of(row, rows) for row in rows.memberships],
        support_grants=[
            MeSupportGrant(
                workspace_id=grant.workspace_id,
                organisation_id=grant.organisation_id,
                workspace_name=grant.workspace_name,
                ends_at=grant.ends_at,
            )
            for grant in rows.support_grants
        ],
    )


async def me_for(sessions: async_sessionmaker[AsyncSession], user_id: UUID) -> tuple[Me, int]:
    async with open_transaction(sessions, workspace_id=None, user_id=user_id) as session:
        rows = await read_me(session)
    return assemble_me(rows), 1 if rows.user is None else rows.user.version


# GET /v1/me: the caller's rows as organisations and memberships with capabilities, flags and start route.
