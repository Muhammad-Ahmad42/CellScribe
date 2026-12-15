import asyncio
import json
from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import ModelSettings, Price
from cellscribe.integrations.model_gateway.types import ModelReply
from cellscribe.modules.agent.jobs import KINDS
from cellscribe.modules.agent.ports import AGENT_SERVICE, Ports
from cellscribe.modules.agent.types import Inbound
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE, LazyRuntime, ModelRuntime
from cellscribe.modules.ai.types import Packet
from cellscribe.modules.analysis import service as analysis
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import work_once

INSERT_APPROVAL = text(
    "INSERT INTO workflow.approval (id, workspace_id, subject_type, subject_id, content_hash) "
    "VALUES (:id, core.current_workspace(), :type, :subject, :hash)"
)
ENQUEUE = "SELECT core.enqueue_job('agent', CAST(:p AS jsonb), :d, NULL)"
DAY = datetime(2026, 11, 17, tzinfo=UTC)


def replies(*texts: str) -> list[ModelReply]:
    return [ModelReply(each, 100, 50, "m", None, 5) for each in texts]


class ScriptedRuntime(LazyRuntime):
    def __init__(self, gateway: ScriptedGateway) -> None:
        super().__init__({})
        settings = ModelSettings(
            mode="scripted",
            primary="m",
            prices={"m": Price(input=Decimal(1), output=Decimal(1))},
            currency="USD",
            daily_budget=None,
        )
        self.made = ModelRuntime(gateway, settings)

    def get(self) -> ModelRuntime:
        return self.made


@dataclass
class FakeInbox:
    body: str
    thread: UUID
    sender: str = "ops@operator.example"

    async def read(self, session: AsyncSession, message_id: UUID) -> Inbound | None:
        return Inbound(message_id, self.thread, self.sender, None, "Worst cells", self.body, DAY, "pass")


class FakePackets:
    async def store(self, session: AsyncSession, packet: Packet, reply_id: UUID) -> UUID | None:
        return None


class RealApprovals:
    async def request(
        self, session: AsyncSession, reply_id: UUID, content_hash: str, subject_type: str = "reply"
    ) -> UUID:
        found = uuid7()
        values = {"id": found, "subject": reply_id, "hash": content_hash, "type": subject_type}
        await session.execute(INSERT_APPROVAL, values)
        return found


def worst(rank: int = 1) -> analysis.WorstCell:
    return analysis.WorstCell(rank, 7, "LON-0042", "Drop rate", "%", "major", 3.45, 0.8, None, None)


def add_message(admin: Admin, workspace: UUID, sender: str = "ops@operator.example") -> tuple[UUID, UUID]:
    mailbox, thread, message = uuid7(), uuid7(), uuid7()
    admin.execute(
        "INSERT INTO intake.mailbox (id, workspace_id, address) VALUES (%s, %s, %s)",
        (mailbox, workspace, f"in-{mailbox}@cellscribe.example"),
    )
    admin.execute(
        "INSERT INTO intake.mail_thread (id, workspace_id, mailbox_id, thread_key) VALUES (%s, %s, %s, %s)",
        (thread, workspace, mailbox, f"<{message}@x>"),
    )
    auth = json.dumps({"results": "ok", "envelope_from": sender, "key_id": "k1"})
    admin.execute(
        "INSERT INTO intake.mail_message (id, workspace_id, thread_id, mailbox_id, internet_message_id, "
        "from_addr, received_at, auth, headers, raw_key, gate, gated_at) VALUES (%s, %s, %s, %s, %s, %s, "
        "now(), CAST(%s AS jsonb), '{}', 'k', 'pass', now())",
        (message, workspace, thread, mailbox, f"<{message}@x>", sender, auth),
    )
    return message, thread


def set_autonomy(admin: Admin, workspace: UUID, autonomy: str, domains: list[str]) -> None:
    admin.execute(
        "INSERT INTO agent.setting (workspace_id, autonomy, inside_domains) VALUES (%s, %s, %s)",
        (workspace, autonomy, domains),
    )


LEFTOVERS = (
    "UPDATE core.job SET done_at = now() WHERE workspace_id <> %s AND done_at IS NULL AND failed_at IS NULL"
)


def drain_others(admin: Admin, workspace: UUID) -> None:
    admin.execute(LEFTOVERS, (workspace,))


def registry() -> JobRegistry:
    found = JobRegistry()
    for kind in KINDS:
        found.register(kind)
    return found


def run_agent(
    database: Database, workspace: UUID, message: UUID, inbox: FakeInbox, gateway: ScriptedGateway
) -> bool:
    payload = json.dumps({"message_id": str(message)})
    scalar(database, ENQUEUE, {"p": payload, "d": f"agent:{message}"}, As(workspace=workspace))
    ports = Ports(inbox, FakePackets(), RealApprovals())
    services = {AGENT_SERVICE: ports, MODEL_SERVICE: ScriptedRuntime(gateway)}
    return asyncio.run(work_once(database, registry(), "workspace", services))


# Helpers for the agent tests: a passed message, settings, fake ports, a scripted model and one worker pass.
