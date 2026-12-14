from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.problems import VALIDATION, FieldError, FieldErrorCode, ProblemError
from cellscribe.core.rate_limits import Rule
from cellscribe.modules.admin.invitations import mailer, repository
from cellscribe.modules.admin.invitations.schemas import InvitationRequest, InvitationsSend, InvitationsSent
from cellscribe.modules.admin.invitations.service import take_or_refuse
from cellscribe.modules.admin.invitations.views import invitation_view
from cellscribe.modules.admin.memberships import repository as memberships
from cellscribe.modules.admin.memberships.roles import offered_roles

SENDS = Rule("invitation_send", 60, 3600)
WAITING = "An invitation to {name} is already waiting for this address."
MEMBER = "This person already works in {name}."


def refuse(pointer: str, detail: str, code: FieldErrorCode | None = None) -> FieldError:
    return FieldError(pointer=pointer, detail=detail, code=code)


async def current_pairs(
    session: AsyncSession, org: UUID
) -> tuple[set[tuple[UUID, str]], set[tuple[UUID, str]]]:
    waiting = {
        (row.workspace_id, row.email.lower())
        for row in await repository.all_member_invitations(session, org)
        if row.state == "waiting"
    }
    members: set[tuple[UUID, str]] = set()
    cursor: UUID | None = None
    while True:
        rows = await memberships.page(session, org, cursor, None)
        members.update((row.workspace_id, (row.email or "").lower()) for row in rows)
        if len(rows) < 50:
            return waiting, members
        cursor = rows[-1].id


def row_errors(
    index: int,
    row: InvitationRequest,
    names: dict[UUID, str],
    seen: tuple[set[tuple[UUID, str]], set[tuple[UUID, str]]],
) -> list[FieldError]:
    found: list[FieldError] = []
    waiting, members = seen
    if row.role not in {role.value for role in offered_roles()}:
        found.append(refuse(f"/invitations/{index}/role", "That role isn't offered.", "role_not_offered"))
    for place, workspace in enumerate(row.workspace_ids):
        pointer = f"/invitations/{index}/workspace_ids/{place}"
        key = (workspace, row.email.lower())
        if workspace not in names:
            found.append(refuse(pointer, "is not one of this organisation's workspaces"))
        elif key in members:
            found.append(refuse(pointer, MEMBER.format(name=names[workspace]), "already_member"))
        elif key in waiting:
            found.append(refuse(pointer, WAITING.format(name=names[workspace]), "invitation_waiting"))
        else:
            waiting.add(key)
    return found


async def send(
    session: AsyncSession, context: OrganisationContext, body: InvitationsSend, made: list[mailer.Queued]
) -> Answer:
    org = context.organisation_id
    names = await memberships.workspace_names(session, org)
    seen = await current_pairs(session, org)
    errors = [e for i, row in enumerate(body.invitations) for e in row_errors(i, row, names, seen)]
    if errors:
        raise ProblemError(VALIDATION, errors=errors)
    created: list[UUID] = []
    for row in body.invitations:
        for workspace in row.workspace_ids:
            await take_or_refuse(session, SENDS, str(org))
            invitation = await repository.create(session, org, workspace, row.role, row.email)
            created.append(invitation)
            made.append((invitation, workspace, row.email))
    rows = {row.id: row for row in await repository.all_member_invitations(session, org)}
    return Answer(201, InvitationsSent(data=[invitation_view(rows[each], names) for each in created]))


# O12's send: the whole request checked first, then one invitation per person and workspace, all or nothing.
