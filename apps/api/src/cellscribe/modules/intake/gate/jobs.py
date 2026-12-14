import logging
from collections.abc import Mapping
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind, JobSubject, PayloadIds
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.modules.intake.effective_rules import effective_rules
from cellscribe.modules.intake.gate import sender, store
from cellscribe.modules.intake.gate.decide import Decision, decide
from cellscribe.modules.intake.gate.files import Checked, Placement, check_attachment, object_key
from cellscribe.modules.intake.gate.message import (
    MessageLimitError,
    ParsedMessage,
    parse_message_bounded,
    read_raw,
)
from cellscribe.modules.intake.gate.reasons import file_reasons
from cellscribe.modules.intake.gate.settings import GATE_SERVICE, GateSettings
from cellscribe.modules.intake.gate.store import Filled, MessageRow
from cellscribe.modules.intake.jobs import BadPayloadError, scanner_of, storage_of
from cellscribe.modules.intake.masking import mask
from cellscribe.modules.intake.untrusted import escape_body, escape_line

logger = logging.getLogger("cellscribe.intake")

GATE = "gate"
STEPS = {
    "reading_message": "Reading the email",
    "checking_sender": "Checking the sender",
    "checking_files": "Checking the files",
    "deciding": "Deciding",
}
EXISTING = text(
    "SELECT id FROM intake.mail_message WHERE id = ANY(:ids) AND workspace_id = core.current_workspace()"
)


def payload_message(context: JobContext) -> UUID:
    try:
        return UUID(str(context.payload.get("message_id")))
    except ValueError as error:
        raise BadPayloadError from error


def settings_of(context: JobContext) -> GateSettings:
    found = context.services.get(GATE_SERVICE)
    return found if isinstance(found, GateSettings) else GateSettings()


async def gate_subjects(session: AsyncSession, payloads: PayloadIds) -> Mapping[int, JobSubject]:
    wanted = {job: ids["message_id"] for job, ids in payloads.items() if "message_id" in ids}
    rows = await session.execute(EXISTING.bindparams(ids=sorted(set(wanted.values()))))
    present = {row.id for row in rows}
    return {
        job: JobSubject(target_kind="email", target_id=uid) for job, uid in wanted.items() if uid in present
    }


def _filled(parsed: ParsedMessage | None) -> Filled:
    if parsed is None:
        return Filled(None, None, None, "")
    subject = escape_line(mask(parsed.subject, parsed.names), 998)
    body = escape_body(mask(parsed.body, parsed.names), 20_000)
    return Filled(subject or None, escape_line(parsed.from_name, 256) or None, body or None, "")


async def _read(context: JobContext, row: MessageRow) -> tuple[ParsedMessage | None, str | None]:
    key = StorageKey(row.raw_key)
    if key.workspace_id != context.workspace_id:
        raise BadPayloadError
    try:
        return await parse_message_bounded(await read_raw(storage_of(context).chunks(key))), None
    except MessageLimitError as limit:
        logger.warning("message %s is beyond the gate's limits: %s", row.id, limit.why)
        return None, limit.why


def _sender_reasons(row: MessageRow, allowed: bool) -> set[str]:
    found = set()
    results = row.auth.get("results")
    if not allowed:
        found.add("sender_not_allowed")
    if not isinstance(results, str) or not sender.authentication_passes(results, row.from_addr):
        found.add("authentication_failed")
    return found


async def _files(
    context: JobContext, row: MessageRow, parsed: ParsedMessage | None, workspace: UUID
) -> tuple[Checked, ...]:
    async with context.transaction() as session:
        rules = await effective_rules(session)
    storage, scanner = storage_of(context), scanner_of(context)
    found = []
    for number, file in enumerate(parsed.attachments if parsed else (), start=1):
        key = object_key(workspace, row.id, number)
        found.append(
            await check_attachment(storage, scanner, rules, file, Placement(key, number, row.received_at))
        )
    return tuple(found)


def _notes(row: MessageRow) -> dict[str, object]:
    auto = str(row.headers.get("auto_submitted", "")).strip().lower()
    return {
        "reply_to_differs": sender.reply_to_differs(row.headers, row.from_addr),
        "auto_submitted": auto not in ("", "no"),
        "precedence": "precedence" in row.headers,
    }


async def gate(context: JobContext) -> None:
    message_id = payload_message(context)
    async with context.transaction() as session:
        row = await store.message_by_id(session, message_id)
    if row is None or row.gate is not None or context.workspace_id is None:
        logger.info("job %s found message %s already gated or missing", context.id, message_id)
        return
    await context.set_step("reading_message")
    parsed, limit = await _read(context, row)
    await context.set_step("checking_sender")
    async with context.transaction() as session:
        allowed = await sender.is_allowed(session, row.from_addr)
    reasons = _sender_reasons(row, allowed)
    sender_ok = not reasons
    await context.set_step("checking_files")
    files = await _files(context, row, parsed, context.workspace_id)
    reasons |= file_reasons(files) | ({"archive_limits"} if limit else set())
    await context.set_step("deciding")
    decision = Decision(_filled(parsed), files, reasons, sender_ok, _notes(row))
    async with context.transaction() as session:
        outcome = await decide(session, row, context.workspace_id, settings_of(context), decision)
    logger.info("message %s of job %s gated: %s", message_id, context.id, outcome)


KINDS = (JobKind(GATE, "workspace", gate, "Check an email", steps=STEPS, subjects=gate_subjects),)


# The gate job: read the email, check the sender and the files, then pass it to the agent or hold it.
