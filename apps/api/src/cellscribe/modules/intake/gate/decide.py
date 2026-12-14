from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.rate_limits import Rule, take
from cellscribe.modules.intake import repository
from cellscribe.modules.intake.gate import store
from cellscribe.modules.intake.gate.files import Checked
from cellscribe.modules.intake.gate.reasons import ordered
from cellscribe.modules.intake.gate.settings import WINDOW_SECONDS, GateSettings
from cellscribe.modules.intake.gate.store import Filled, MessageRow


@dataclass(frozen=True)
class Decision:
    filled: Filled
    files: tuple[Checked, ...]
    reasons: set[str]
    sender_ok: bool
    notes: dict[str, object]


async def _limits(session: AsyncSession, row: MessageRow, workspace: UUID, limits: GateSettings) -> set[str]:
    sender = Rule("gate_sender", limits.sender_limit, WINDOW_SECONDS)
    overall = Rule("gate_workspace", limits.workspace_limit, WINDOW_SECONDS)
    found = set()
    if not (await take(session, sender, f"{workspace}:{row.from_addr}")).allowed:
        found.add("sender_limit")
    if not (await take(session, overall, str(workspace))).allowed:
        found.add("workspace_limit")
    return found


async def _hold(session: AsyncSession, row: MessageRow, reasons: tuple[str, ...]) -> None:
    hold = await store.add_hold(session, row.id, reasons)
    if hold is not None:
        await repository.enqueue(session, "notify", {"hold_id": str(hold)}, f"notify:hold:{hold}")
    await append_event(session, OutboxEvent(EventType.QUARANTINE_CHANGED, "email", str(row.id)))


async def decide(
    session: AsyncSession, row: MessageRow, workspace: UUID, limits: GateSettings, decision: Decision
) -> str | None:
    if not await store.lock_ungated(session, row.id):
        return None
    found = set(decision.reasons)
    if decision.sender_ok:
        found |= await _limits(session, row, workspace, limits)
    reasons = ordered(found)
    gate = "quarantine" if reasons else "pass"
    await store.fill_message(session, row, Filled(**{**decision.filled.__dict__, "gate": gate}))
    await store.add_attachments(session, row.id, decision.files)
    if reasons:
        await _hold(session, row, reasons)
    else:
        await repository.enqueue(session, "agent", {"message_id": str(row.id)}, f"agent:{row.id}")
    detail = {**decision.notes, "reasons": list(reasons), "attachments": len(decision.files)}
    await store.audit(session, "email.held" if reasons else "email.passed", row.id, detail)
    return gate


# The gate's decision in one transaction: limits, the message filled, files, then a hold or the agent job.
