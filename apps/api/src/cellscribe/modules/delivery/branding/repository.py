from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

LOCK = text(
    "SELECT pg_advisory_xact_lock(hashtextextended('branding:' || core.current_workspace()::text, 0))"
)
READ = text(
    "SELECT display_name, version, logo, logo_key, logo_mail_key FROM delivery.branding "
    "WHERE workspace_id = core.current_workspace()"
)
DEFAULT_NAME = text(
    "SELECT coalesce(nullif(btrim(operator_name), ''), name) FROM core.workspace "
    "WHERE id = core.current_workspace()"
)
SAVE = text(
    "INSERT INTO delivery.branding (workspace_id, display_name, logo_key, logo_mail_key, logo, updated_by, "
    "version) VALUES (core.current_workspace(), :name, :key, :mail, CAST(:logo AS jsonb), :user, :version) "
    "ON CONFLICT (workspace_id) DO UPDATE SET display_name = EXCLUDED.display_name, "
    "logo_key = EXCLUDED.logo_key, logo_mail_key = EXCLUDED.logo_mail_key, logo = EXCLUDED.logo, "
    "updated_by = EXCLUDED.updated_by, updated_at = now(), version = EXCLUDED.version"
)
CLOSE_SPAN = text("UPDATE delivery.branding_logo SET last_version = :version WHERE last_version IS NULL")
OPEN_SPAN = text(
    "INSERT INTO delivery.branding_logo (id, workspace_id, logo_key, logo_mail_key, details, first_version, "
    "created_by) VALUES (:id, core.current_workspace(), :key, :mail, CAST(:details AS jsonb), :version, "
    ":user)"
)
KEY_AT = text(
    "SELECT logo_key FROM delivery.branding_logo WHERE first_version <= :version "
    "AND (last_version IS NULL OR last_version >= :version) ORDER BY first_version DESC LIMIT 1"
)
CURRENT_KEY = text("SELECT logo_key FROM delivery.branding WHERE workspace_id = core.current_workspace()")
NAMES = text("SELECT user_id, display_name FROM core.member_names()")
AUDIT = text("SELECT delivery.audit_branding(:action, :version)")


@dataclass(frozen=True)
class BrandingRow:
    display_name: str
    version: int
    logo: dict[str, object] | None
    logo_key: str | None
    logo_mail_key: str | None


@dataclass(frozen=True)
class NewState:
    name: str
    version: int
    user: UUID
    logo: dict[str, object] | None
    key: str | None
    mail: str | None


async def lock(session: AsyncSession) -> None:
    await session.execute(LOCK)


async def read(session: AsyncSession) -> BrandingRow | None:
    row = (await session.execute(READ)).first()
    if row is None:
        return None
    logo = row.logo if isinstance(row.logo, dict) else None
    return BrandingRow(str(row.display_name), int(row.version), logo, row.logo_key, row.logo_mail_key)


async def default_name(session: AsyncSession) -> str:
    return str(await session.scalar(DEFAULT_NAME) or "CellScribe")


async def save(session: AsyncSession, state: NewState, details_json: str | None) -> None:
    values = {
        "name": state.name,
        "key": state.key,
        "mail": state.mail,
        "logo": details_json,
        "user": state.user,
        "version": state.version,
    }
    await session.execute(SAVE, values)


async def audit(session: AsyncSession, action: str, version: int) -> None:
    await session.execute(AUDIT, {"action": action, "version": version})


async def close_span(session: AsyncSession, version: int) -> None:
    await session.execute(CLOSE_SPAN, {"version": version})


async def open_span(session: AsyncSession, span_id: UUID, state: NewState, details_json: str) -> None:
    values = {
        "id": span_id,
        "key": state.key,
        "mail": state.mail,
        "details": details_json,
        "version": state.version,
        "user": state.user,
    }
    await session.execute(OPEN_SPAN, values)


async def key_for(session: AsyncSession, version: int | None) -> str | None:
    found = await session.scalar(
        CURRENT_KEY if version is None else KEY_AT, {"version": version} if version is not None else {}
    )
    return None if found is None else str(found)


async def member_names(session: AsyncSession) -> dict[UUID, str]:
    return {row.user_id: str(row.display_name) for row in await session.execute(NAMES)}


# Branding database access: the row, the logo spans by version, and the one upsert every write goes through.
