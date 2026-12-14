import hashlib
import logging
from uuid import UUID

from fastapi import Request
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.runtime import AccessRuntime
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import RATE_LIMITED, UNAVAILABLE, ProblemError
from cellscribe.core.rate_limits import Rule, take
from cellscribe.core.tenancy import open_transaction
from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.modules.intake.hook import repository
from cellscribe.modules.intake.hook.envelope import decode, normalise_recipient
from cellscribe.modules.intake.hook.parse import ParsedHeaders, parse_headers, sha_form
from cellscribe.modules.intake.hook.problems import SIGNATURE_INVALID
from cellscribe.modules.intake.hook.reader import pieces, read_body
from cellscribe.modules.intake.hook.settings import HookRuntime
from cellscribe.modules.intake.hook.signature import Signed, is_valid, read_signed

logger = logging.getLogger("cellscribe.hook")


def hook_parts(request: Request) -> tuple[HookRuntime, async_sessionmaker[AsyncSession], Storage]:
    hook = getattr(request.app.state, "hook", None)
    access = getattr(request.app.state, "runtime", None)
    stores = getattr(request.app.state, "storage", None)
    if not isinstance(hook, HookRuntime) or not isinstance(access, AccessRuntime):
        raise ProblemError(UNAVAILABLE)
    if not isinstance(stores, StorageRuntime):
        raise ProblemError(UNAVAILABLE)
    return hook, access.sessions, stores.storage


def authenticate(request: Request, body: bytes, hook: HookRuntime) -> Signed:
    signed = read_signed(request.headers)
    if signed is None or not is_valid(signed, body, hook.settings, hook.clock()):
        raise ProblemError(SIGNATURE_INVALID)
    return signed


async def count_calls(sessions: async_sessionmaker[AsyncSession], rule: Rule, subject: str) -> int:
    async with open_transaction(sessions, workspace_id=None, user_id=None) as session:
        verdict = await take(session, rule, subject)
    return 0 if verdict.allowed else verdict.retry_after


def raw_key_for(workspace: UUID, mailbox: UUID, message_id: str) -> StorageKey:
    digest = hashlib.sha256(message_id.encode("utf-8", errors="replace")).hexdigest()
    return workspace_key(workspace, "mail", str(mailbox), digest)


def auth_for(signed: Signed, body_hash: str) -> dict[str, str]:
    return {
        "results": decode(signed.auth_results),
        "envelope_from": decode(signed.envelope_from),
        "key_id": signed.key_id,
        "body_sha256": body_hash,
    }


def message_values(
    ids: tuple[UUID, UUID], parsed: ParsedHeaders, signed: Signed, raw_key: StorageKey, body_hash: str
) -> dict[str, object]:
    thread, mailbox = ids
    return {
        "id": uuid7(),
        "thread": thread,
        "mailbox": mailbox,
        "message_id": parsed.message_id,
        "from_addr": parsed.from_addr,
        "envelope_to": normalise_recipient(signed.envelope_to),
        "auth": auth_for(signed, body_hash),
        "headers": parsed.headers,
        "raw_key": raw_key.value,
    }


async def insert_once(
    session: AsyncSession, storage: Storage, body: bytes, values: dict[str, object]
) -> bool:
    inserted = await repository.insert_message(session, values)
    if inserted is None:
        return False
    await storage.put_stream(StorageKey(str(values["raw_key"])), pieces(body), overwrite=True)
    await repository.enqueue_gate(session, inserted)
    return True


async def store_message(
    sessions: async_sessionmaker[AsyncSession],
    storage: Storage,
    found: tuple[UUID, UUID],
    body: bytes,
    signed: Signed,
) -> None:
    workspace, mailbox = found
    parsed = parse_headers(body)
    digest = hashlib.sha256(body).hexdigest()
    async with open_transaction(sessions, workspace_id=workspace, user_id=None) as session:
        thread = await repository.upsert_thread(session, uuid7(), mailbox, parsed.thread_key)
        raw_key = raw_key_for(workspace, mailbox, parsed.message_id)
        values = message_values((thread, mailbox), parsed, signed, raw_key, digest)
        if await insert_once(session, storage, body, values):
            return
        stored = await repository.stored_body_hash(session, mailbox, parsed.message_id)
        if stored is None or stored == digest:
            return
        other = sha_form(body)
        values.update(message_id=other, raw_key=raw_key_for(workspace, mailbox, other).value)
        await insert_once(session, storage, body, values)


async def find_mailbox(
    sessions: async_sessionmaker[AsyncSession], recipient: str
) -> tuple[UUID, UUID] | None:
    if not recipient or "\x00" in recipient:
        return None
    async with open_transaction(sessions, workspace_id=None, user_id=None) as session:
        return await repository.resolve(session, recipient)


async def limit(wait: int) -> None:
    if wait:
        raise ProblemError(RATE_LIMITED, headers={"Retry-After": str(wait)})


async def receive(request: Request) -> None:
    hook, sessions, storage = hook_parts(request)
    body = await read_body(request)
    signed = authenticate(request, body, hook)
    recipient = normalise_recipient(signed.envelope_to)
    settings = hook.settings
    try:
        recipient_rule = Rule("hook-recipient", settings.recipient_limit, settings.window_seconds)
        await limit(await count_calls(sessions, recipient_rule, recipient))
        found = await find_mailbox(sessions, recipient)
        if found is None:
            return
        workspace_rule = Rule("hook-workspace", settings.workspace_limit, settings.window_seconds)
        await limit(await count_calls(sessions, workspace_rule, str(found[0])))
        await store_message(sessions, storage, found, body, signed)
    except (SQLAlchemyError, OSError):
        logger.error("the hook could not take a message")
        raise ProblemError(UNAVAILABLE) from None


# The hook's rules in order: size, signature, recipient limit, lookup, workspace limit, storing.
