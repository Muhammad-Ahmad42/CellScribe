from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.database_errors import MESSAGE_PROBLEMS
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.problems import ProblemError
from cellscribe.core.rate_limits import Rule
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.admin.invitations import repository
from cellscribe.modules.admin.invitations.schemas import InvitationAccepted, InvitationPreview
from cellscribe.modules.admin.invitations.service import take_or_refuse
from cellscribe.modules.admin.memberships.roles import role_option

PREVIEWS = Rule("invitation_preview", 10, 60)
LONGEST_TOKEN = 200
REFUSED = {
    "invalid": ("CS404", "invitation-invalid"),
    "used": ("CS409", "invitation-used"),
    "expired": ("CS410", "invitation-expired"),
}


def text_of(value: object) -> str | None:
    return None if value is None else str(value)


async def preview(sessions: async_sessionmaker[AsyncSession], address: str, token: str) -> InvitationPreview:
    async with open_transaction(sessions, workspace_id=None, user_id=None) as session:
        await take_or_refuse(session, PREVIEWS, address)
        row = await repository.preview(session, token if len(token) <= LONGEST_TOKEN else "")
    state = str(row["state"])
    if state in REFUSED:
        raise ProblemError(MESSAGE_PROBLEMS[REFUSED[state]])
    member = row["kind"] == "member"
    return InvitationPreview(
        inviter_name=text_of(row["inviter_name"]),
        organisation_name=str(row["organisation_name"]),
        workspace_name=text_of(row["workspace_name"]) if member else None,
        role=role_option(str(row["role"])).label if member else None,
        email=str(row["email"]),
        account_exists=bool(row["account_exists"]),
    )


async def accept(session: AsyncSession, token: str) -> Answer:
    joined, target = await repository.accept(session, token if len(token) <= LONGEST_TOKEN else "")
    if joined == "organisation":
        return Answer(
            200, InvitationAccepted(joined="organisation", organisation_id=target, workspace_id=None)
        )
    org: UUID = await repository.organisation_of(session, target)
    return Answer(200, InvitationAccepted(joined="workspace", organisation_id=org, workspace_id=target))


# A2's preview by token, limited per client address, and accepting as the signed-in person.
