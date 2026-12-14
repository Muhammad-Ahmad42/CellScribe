from uuid import UUID

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.intake.people import member_names
from cellscribe.modules.intake.quarantine import repository
from cellscribe.modules.intake.quarantine.repository import HoldRow, Window
from cellscribe.modules.intake.quarantine.schemas import QuarantinedEmail, QuarantinePage
from cellscribe.modules.intake.quarantine.views import detail_view, item_view
from cellscribe.modules.intake.rules.cursor import decode_cursor, encode_cursor


def listed_patterns(row: HoldRow) -> list[str]:
    domain = row.from_addr.rsplit("@", 1)[-1] if "@" in row.from_addr else ""
    return [row.from_addr, f"@{domain}"] if domain else [row.from_addr]


async def list_quarantine(context: WorkspaceContext, limit: int, cursor: str | None) -> QuarantinePage:
    after = decode_cursor(cursor)
    async with context.transaction() as session:
        rows = await repository.holds(session, Window(after=after, limit=limit + 1))
        total = await repository.open_total(session)
    shown = rows[:limit]
    following = encode_cursor(shown[-1].held_at, shown[-1].hold_id) if len(rows) > limit else None
    return QuarantinePage(data=[item_view(row) for row in shown], total=total, next_cursor=following)


async def get_email(context: WorkspaceContext, email_id: UUID) -> QuarantinedEmail:
    may_read = Capability.QUARANTINE_RELEASE in context.capabilities
    async with context.transaction() as session:
        rows = await repository.holds(session, Window(message=email_id, open_only=False, with_body=may_read))
        if not rows:
            raise ProblemError(NOT_FOUND)
        files = await repository.attachments(session, email_id)
        listed = await repository.sender_listed(session, listed_patterns(rows[0]))
        names = await member_names(session)
    return detail_view(rows[0], files, context.capabilities, listed, names)


# The held emails' reads: the page with its total, and one email as its checks, files, text and actions.
