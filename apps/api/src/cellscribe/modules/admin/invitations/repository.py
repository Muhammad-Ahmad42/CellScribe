from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

PAGE_SIZE = 200
PAGE = text(
    "SELECT id, kind, workspace_id, role, email, state, created_at, expires_at, accepted_at, revoked_at, "
    "invited_by, invited_by_name, workspace_name "
    "FROM core.org_invitations_page(:org, CAST(:cursor AS uuid), :limit)"
)
WORKSPACE_PAGE = text(
    "SELECT i.id, i.workspace_id, i.role, i.email, i.invited_by, i.created_at, i.expires_at, "
    "i.accepted_at, i.revoked_at, CASE WHEN i.accepted_at IS NOT NULL THEN 'joined' "
    "WHEN i.revoked_at IS NOT NULL THEN 'withdrawn' WHEN i.expires_at <= now() THEN 'expired' "
    "ELSE 'waiting' END FROM core.invitation i WHERE i.workspace_id = core.current_workspace() "
    "AND i.kind = 'member' AND (CAST(:cursor AS uuid) IS NULL OR (i.created_at, i.id) < "
    "(SELECT c.created_at, c.id FROM core.invitation c WHERE c.id = CAST(:cursor AS uuid))) "
    "ORDER BY i.created_at DESC, i.id DESC LIMIT :limit"
)
CREATE = text("SELECT core.create_invitation(:org, :ws, :role, :email)")
RESEND = text("SELECT core.resend_invitation(:id)")
WITHDRAW = text("SELECT core.withdraw_invitation(:id)")
PREVIEW = text("SELECT * FROM core.invitation_preview(:token)")
ACCEPT = text("SELECT joined, target_id FROM core.accept_invitation(:token)")
ORGANISATION_OF = text("SELECT organisation_id FROM core.workspace WHERE id = :id")
STATE_WORDS = {"open": "waiting", "accepted": "joined", "withdrawn": "withdrawn", "expired": "expired"}


@dataclass(frozen=True)
class InvitationRow:
    id: UUID
    workspace_id: UUID
    role: str
    email: str
    state: str
    created_at: datetime
    expires_at: datetime
    accepted_at: datetime | None = None
    revoked_at: datetime | None = None
    invited_by: UUID | None = None
    invited_by_name: str | None = None
    workspace_name: str | None = None


async def all_member_invitations(session: AsyncSession, org: UUID) -> list[InvitationRow]:
    found: list[InvitationRow] = []
    cursor: UUID | None = None
    while True:
        rows = (await session.execute(PAGE, {"org": org, "cursor": cursor, "limit": PAGE_SIZE})).all()
        found.extend(
            InvitationRow(
                r[0],
                r[2],
                str(r[3]),
                str(r[4]),
                STATE_WORDS[str(r[5])],
                r[6],
                r[7],
                r[8],
                r[9],
                r[10],
                None if r[11] is None else str(r[11]),
                None if r[12] is None else str(r[12]),
            )
            for r in rows
            if r[1] == "member" and r[2] is not None
        )
        if len(rows) < PAGE_SIZE:
            return found
        cursor = rows[-1][0]


async def workspace_page(session: AsyncSession, cursor: UUID | None, limit: int) -> list[InvitationRow]:
    rows = await session.execute(WORKSPACE_PAGE, {"cursor": cursor, "limit": limit})
    return [
        InvitationRow(r[0], r[1], str(r[2]), str(r[3]), str(r[9]), r[5], r[6], r[7], r[8], r[4]) for r in rows
    ]


async def create(session: AsyncSession, org: UUID, workspace: UUID, role: str, email: str) -> UUID:
    found = await session.scalar(CREATE, {"org": org, "ws": workspace, "role": role, "email": email})
    return UUID(str(found))


async def resend(session: AsyncSession, invitation_id: UUID) -> None:
    await session.execute(RESEND, {"id": invitation_id})


async def withdraw(session: AsyncSession, invitation_id: UUID) -> bool:
    return bool(await session.scalar(WITHDRAW, {"id": invitation_id}))


async def preview(session: AsyncSession, token: str) -> dict[str, object]:
    row = (await session.execute(PREVIEW, {"token": token})).one()
    return dict(row._mapping)


async def accept(session: AsyncSession, token: str) -> tuple[str, UUID]:
    row = (await session.execute(ACCEPT, {"token": token})).one()
    return str(row[0]), UUID(str(row[1]))


async def organisation_of(session: AsyncSession, workspace_id: UUID) -> UUID:
    return UUID(str(await session.scalar(ORGANISATION_OF, {"id": workspace_id})))


# Calls of the invitation definers, the organisation's pages and the workspace's own rows.
