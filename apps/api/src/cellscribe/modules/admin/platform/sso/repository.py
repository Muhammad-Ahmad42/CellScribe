from collections.abc import Mapping
from typing import Any
from uuid import UUID

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.admin.platform.sso.store import MappingRow, ProviderCheck, SsoRecord

READ = text("SELECT * FROM core.sso_read(:org)")
SAVE = text(
    "SELECT core.sso_save(:org, :expected, :enabled, :protocol, :url, :client, :secret, :domains, :mappings)"
).bindparams(bindparam("mappings", type_=JSONB()))
NOTE = text("SELECT core.sso_note_test(:org, :result, :at, :reason, :groups, :fingerprint)")


def mapping_rows(raw: object) -> tuple[MappingRow, ...]:
    items: list[Mapping[str, Any]] = raw if isinstance(raw, list) else []
    return tuple(MappingRow(each["group"], each["role"], UUID(each["workspace_id"])) for each in items)


def check_of(row: RowMapping) -> ProviderCheck | None:
    if row["test_result"] is None or row["test_fingerprint"] is None:
        return None
    protocol, url, client = row["test_fingerprint"]
    return ProviderCheck(
        row["test_result"],
        row["tested_at"],
        row["test_reason"],
        row["test_group_count"],
        (protocol, url, client),
    )


def record_of(row: RowMapping) -> SsoRecord:
    return SsoRecord(
        enabled=row["enabled"],
        protocol=row["protocol"],
        provider_url=row["provider_url"],
        client_id=row["client_id"],
        sealed_secret=bytes(row["secret_enc"]) if row["secret_enc"] is not None else None,
        domains=tuple(row["domains"]),
        mappings=mapping_rows(row["mappings"]),
        last_test=check_of(row),
        version=row["version"],
    )


async def read(session: AsyncSession, organisation_id: UUID) -> SsoRecord:
    found = (await session.execute(READ, {"org": organisation_id})).mappings().first()
    return SsoRecord() if found is None else record_of(found)


async def save(session: AsyncSession, organisation_id: UUID, expected: int, record: SsoRecord) -> int | None:
    values = {
        "org": organisation_id,
        "expected": expected,
        "enabled": record.enabled,
        "protocol": record.protocol,
        "url": record.provider_url,
        "client": record.client_id,
        "secret": record.sealed_secret,
        "domains": list(record.domains),
        "mappings": [
            {"group": each.group, "role": each.role, "workspace_id": str(each.workspace_id)}
            for each in record.mappings
        ],
    }
    saved = (await session.execute(SAVE, values)).scalar_one()
    return None if saved is None else int(saved)


async def note_test(session: AsyncSession, organisation_id: UUID, check: ProviderCheck) -> None:
    values = {
        "org": organisation_id,
        "result": check.result,
        "at": check.tested_at,
        "reason": check.reason,
        "groups": check.group_count,
        "fingerprint": list(check.fingerprint),
    }
    await session.execute(NOTE, values)


# Reads and writes one organisation's company sign-in row through the closed core.sso_* functions.
