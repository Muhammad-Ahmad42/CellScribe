from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.text.escaping import escape_body, escape_line
from cellscribe.modules.agent.reads import state
from cellscribe.modules.agent.reads.emails import SUBJECT_LIMIT, sender_of
from cellscribe.modules.agent.schemas_emails import Email
from cellscribe.modules.intake import service as intake

BODY_LIMIT = 20000
CHECKS = ("allowlist", "authentication", "files", "scan")


def gate_checks(row: state.EmailRow) -> list[dict[str, object]]:
    result = "not_checked" if row.gate is None else ("failed" if row.held else "passed")
    return [{"check": name, "result": result, "detail": None} for name in CHECKS]


async def attachments_of(session: AsyncSession, email_id: UUID) -> list[dict[str, object]]:
    return [
        {
            "name": each.name,
            "media_type": each.media_type,
            "bytes": each.size_bytes,
            "scan": each.scan,
            "load_id": None,
            "health_score": None,
        }
        for each in await intake.read_attachments(session, email_id)
    ]


def hold_of(row: state.EmailRow) -> dict[str, object] | None:
    if row.hold_id is None:
        return None
    return {"reason": (row.hold_reasons or ["unknown_type"])[0], "stage": row.hold_stage, "at": row.held_at}


async def get_email(session: AsyncSession, email_id: UUID) -> Email:
    query = state.email_sql("v.id = :id AND v.workspace_id = core.current_workspace()")
    found = (await session.execute(query, {"id": email_id})).mappings().first()
    if found is None:
        raise ProblemError(NOT_FOUND)
    row = state.EmailRow(**dict(found))
    shown, detail = state.state_of(row)
    message = await intake.read_message(session, email_id)
    body = None
    if row.hold_id is None and message is not None:
        body = {"format": "text", "content": escape_body(message.body, BODY_LIMIT)}
    return Email.model_validate(
        {
            "id": email_id,
            "thread_id": row.thread_id,
            "received_at": row.received_at,
            "sender": sender_of(row),
            "subject": "" if row.hold_id else escape_line(row.subject or "", SUBJECT_LIMIT),
            "body": body,
            "attachments": await attachments_of(session, email_id),
            "gate_checks": gate_checks(row),
            "hold": hold_of(row),
            "release": None,
            "run_id": row.run_id,
            "state": shown,
            "state_detail": detail,
        }
    )


# One email as F3 reads it: the masked text unless held, its files, the gate's checks and its hold.
