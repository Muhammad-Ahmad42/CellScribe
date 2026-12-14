from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

SELECT = "SELECT id, kind, name, config, secret_enc, state, last_error FROM core.integration"
INSERT = text(
    "INSERT INTO core.integration (id, workspace_id, kind, name, config, secret_enc) "
    "VALUES (:id, core.current_workspace(), :kind, :name, :config, :secret) "
    "ON CONFLICT (workspace_id, kind, name) DO NOTHING RETURNING id"
).bindparams(bindparam("config", type_=JSONB()))
ALL = text(SELECT + " ORDER BY name, id")
ONE = text(SELECT + " WHERE id = :id")
RESULT = text(
    "UPDATE core.integration SET state = :state, last_error = :failure, updated_at = now(), "
    "config = config || CAST(:tested AS jsonb) WHERE id = :id"
)


@dataclass(frozen=True)
class IntegrationRow:
    id: UUID
    kind: str
    name: str
    config: dict[str, object]
    secret_enc: bytes | None
    state: str
    last_error: str | None

    @property
    def tested_at(self) -> datetime | None:
        value = self.config.get("last_tested_at")
        return datetime.fromisoformat(value) if isinstance(value, str) else None


def row_of(row: tuple[object, ...]) -> IntegrationRow:
    config = row[3] if isinstance(row[3], dict) else {}
    sealed = bytes(row[4]) if isinstance(row[4], bytes | memoryview) else None
    failure = row[6] if isinstance(row[6], str) else None
    return IntegrationRow(UUID(str(row[0])), str(row[1]), str(row[2]), config, sealed, str(row[5]), failure)


async def insert(session: AsyncSession, values: dict[str, object]) -> bool:
    return (await session.execute(INSERT, values)).first() is not None


async def every(session: AsyncSession) -> list[IntegrationRow]:
    return [row_of(tuple(row)) for row in await session.execute(ALL)]


async def one(session: AsyncSession, integration_id: UUID) -> IntegrationRow | None:
    row = (await session.execute(ONE, {"id": integration_id})).first()
    return None if row is None else row_of(tuple(row))


async def record_result(
    session: AsyncSession, integration_id: UUID, state: str, failure: str | None, tested: str
) -> None:
    values = {"id": integration_id, "state": state, "failure": failure, "tested": tested}
    await session.execute(RESULT, values)


# J15's connection reads and writes: the row with its sealed secret, the list, and a test's result.
