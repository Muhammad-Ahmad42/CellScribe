from collections.abc import Sequence
from uuid import UUID

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.delivery import service as delivery

Queued = tuple[UUID, UUID, str]


async def queue_invitations(context: OrganisationContext, made: Sequence[Queued]) -> None:
    for invitation_id, workspace_id, address in made:
        async with open_transaction(
            context.sessions, workspace_id=workspace_id, user_id=context.user_id
        ) as session:
            await delivery.queue_invitation(session, context.organisation_id, invitation_id, address)


# Queues M1 after the invitations commit, each in its own workspace's short transaction, through delivery.
