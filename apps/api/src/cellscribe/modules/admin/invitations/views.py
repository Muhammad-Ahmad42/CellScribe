from typing import Literal, cast
from uuid import UUID

from cellscribe.modules.admin.invitations.repository import InvitationRow
from cellscribe.modules.admin.invitations.schemas import Invitation, InvitationState, OrganisationInvitation
from cellscribe.modules.admin.memberships.roles import role_option
from cellscribe.modules.admin.organisations.shared import PersonRef

Action = Literal["resend", "withdraw"]
ACTIONS: dict[str, list[Action]] = {"waiting": ["resend", "withdraw"], "expired": ["resend"]}
UNKNOWN_SENDER = UUID(int=0)


def invitation_view(row: InvitationRow, names: dict[UUID, str]) -> Invitation:
    return Invitation.model_validate(base_values(row, names))


def base_values(row: InvitationRow, names: dict[UUID, str]) -> dict[str, object]:
    return {
        "id": row.id,
        "workspace_id": row.workspace_id,
        "workspace_name": row.workspace_name or names.get(row.workspace_id, "Workspace"),
        "email": row.email,
        "role": role_option(row.role).label,
        "state": cast(InvitationState, row.state),
        "created_at": row.created_at,
        "expires_at": row.expires_at,
        "accepted_at": row.accepted_at,
        "revoked_at": row.revoked_at,
    }


def organisation_view(row: InvitationRow, names: dict[UUID, str]) -> OrganisationInvitation:
    sender = PersonRef(id=row.invited_by or UNKNOWN_SENDER, name=row.invited_by_name or "Former member")
    extra = {"invited_by": sender, "allowed_actions": ACTIONS.get(row.state, []), "withheld_actions": []}
    return OrganisationInvitation.model_validate({**base_values(row, names), **extra})


# The invitation as the contract shows it, and as J3 shows it with its sender and the actions left.
