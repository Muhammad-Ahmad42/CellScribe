from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import person
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.tokens import claims, mint, rsa_key

KEY = rsa_key()


@dataclass(frozen=True)
class Space:
    workspace: UUID
    mailbox: UUID
    mailbox_source: UUID
    admin: dict[str, str]
    engineer: dict[str, str]
    admin_id: UUID


def midday_zone() -> str:
    hour = datetime.now(UTC).hour
    offset = (12 - hour + 12) % 24 - 12
    return "Etc/GMT" if offset == 0 else f"Etc/GMT{-offset:+d}"


def headers_for(database: Database, workspace: UUID, role: str) -> tuple[dict[str, str], UUID]:
    with database.admin() as admin:
        user, subject, email = person(admin)
        seed.member(admin, workspace, user, role)
    return {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email))}"}, user


def new_space(database: Database, address: str | None = None) -> Space:
    workspace = new_workspace(database)
    mailbox, source = uuid7(), uuid7()
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO intake.mailbox (id, workspace_id, address) VALUES (%s, %s, %s)",
            (mailbox, workspace, address or f"reports-{mailbox}@mail.example.com"),
        )
        admin.execute(
            "INSERT INTO intake.source (id, workspace_id, kind, name, mailbox_id) "
            "VALUES (%s, %s, 'mailbox', 'Watched mailbox', %s)",
            (source, workspace, mailbox),
        )
    admin_headers, admin_id = headers_for(database, workspace, "workspace_admin")
    engineer, _ = headers_for(database, workspace, "engineer")
    return Space(workspace, mailbox, source, admin_headers, engineer, admin_id)


def set_zone(admin: Admin, workspace: UUID, zone: str) -> None:
    admin.execute("UPDATE core.workspace SET time_zone = %s WHERE id = %s", (zone, workspace))


def add_file(admin: Admin, space: Space, source: UUID, age: timedelta, state: str = "loaded") -> UUID:
    found = uuid7()
    admin.execute(
        "INSERT INTO intake.file (id, workspace_id, source_id, name, size_bytes, sha256, state, received_at) "
        "VALUES (%s, %s, %s, %s, 10, decode(%s, 'hex'), %s, now() - %s::interval)",
        (found, space.workspace, source, f"KPI_{found}.csv", uuid7().hex + uuid7().hex, state, age),
    )
    return found


def audit_actions(admin: Admin, workspace: UUID) -> list[str]:
    rows = admin.execute(
        "SELECT action FROM audit.event WHERE workspace_id = %s ORDER BY seq", (workspace,)
    ).fetchall()
    return [str(row[0]) for row in rows]


# Helpers for the sources and mailboxes database tests: a workspace with a mailbox, its source and two people.
