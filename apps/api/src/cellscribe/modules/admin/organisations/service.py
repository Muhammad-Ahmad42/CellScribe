from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.etags import IfMatch, require_match
from cellscribe.core.names import name_error, refuse_any
from cellscribe.core.problems import CONTENT_CHANGED, NOT_FOUND, ProblemError
from cellscribe.modules.admin.organisations import repository
from cellscribe.modules.admin.organisations.repository import OrganisationRow
from cellscribe.modules.admin.organisations.schemas import Organisation, OrganisationKind, OrganisationUpdate
from cellscribe.modules.admin.organisations.settings import hosted_settings


def organisation_view(row: OrganisationRow) -> Organisation:
    kind: OrganisationKind = "msp" if row.kind == "msp" else "operator"
    return Organisation(
        id=row.id,
        name=row.name,
        kind=kind,
        country=row.country,
        version=row.version,
        workspace_count=row.workspace_count,
        mailbox_domain=hosted_settings().mailbox_domain,
    )


async def get_organisation(context: OrganisationContext) -> Organisation:
    async with context.transaction() as session:
        row = await repository.one_organisation(session, context.organisation_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    return organisation_view(row)


async def update_organisation(
    context: OrganisationContext, expected: IfMatch, update: OrganisationUpdate
) -> Organisation:
    if update.name is not None:
        refuse_any([name_error("/name", update.name)])
    async with context.transaction() as session:
        row = await repository.one_organisation(session, context.organisation_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        require_match(expected, row.version)
        changes = {"name": update.name, "kind": update.kind, "country": update.country}
        if any(value is not None and value != getattr(row, key) for key, value in changes.items()):
            changed = await repository.update_organisation(session, row.id, changes, row.version)
            if changed is None:
                raise ProblemError(CONTENT_CHANGED)
            row = await repository.one_organisation(session, context.organisation_id) or row
    return organisation_view(row)


# The organisation's details: read, and rename under If-Match through the audited definer.
