import json
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from typing import Any

from fastapi import FastAPI
from fastapi.testclient import TestClient
from psycopg import sql

from cellscribe.core.access.runtime import AccessRuntime, build_runtime
from cellscribe.core.config import Settings
from cellscribe.core.db.engine import create_database_engine
from cellscribe.main import create_app
from cellscribe.seed.records import SEED_FILE
from cellscribe.tests.integration.access_app import login
from cellscribe.tests.integration.harness import SUPERUSER, Database, bootstrap, migrate
from cellscribe.tests.tokens import ISSUER, SETTINGS, KeyServer, SigningKey, claims, mint

SEEDED = "cellscribe_seed"
RAW: dict[str, Any] = json.loads(SEED_FILE.read_text(encoding="utf-8"))
EXPECTED: dict[str, Any] = RAW["expected"]
COUNT_TABLES = {
    "organisations": "core.organisation",
    "workspaces": "core.workspace",
    "people": "core.app_user",
    "org_admins": "core.org_admin",
    "memberships": "core.membership",
    "invitations": "core.invitation",
    "jobs": "core.job",
    "kpis": "kpi.definition",
    "groups": "net.cell_group",
    "sources": "intake.source",
    "column_maps": "kpi.column_map",
    "files": "intake.file",
    "loads": "intake.load",
    "source_health": "intake.source_health",
    "runs": "analysis.run",
    "run_steps": "analysis.run_step",
    "run_loads": "analysis.run_load",
    "cause_types": "analysis.cause_type",
    "fault_signatures": "analysis.fault_signature",
    "agent_settings": "agent.setting",
    "sender_allowlist": "intake.sender_allowlist",
    "recipient_lists": "delivery.recipient_list",
    "mailboxes": "intake.mailbox",
    "events": "audit.event",
}


class Loaded:
    def __init__(
        self, database: Database, name: str, client: TestClient, added: dict[str, int], key: SigningKey
    ) -> None:
        self.database, self.name, self.client, self.added, self.key = database, name, client, added, key
        self.offset = datetime.now(UTC) - datetime.fromisoformat(RAW["clock"])

    def counts(self) -> dict[str, int]:
        found: dict[str, int] = {}
        with self.database.admin(self.name) as admin:
            for label, table in COUNT_TABLES.items():
                row = admin.execute(
                    sql.SQL("SELECT count(*) FROM {}").format(sql.Identifier(*table.split(".")))
                ).fetchone()
                found[label] = int(str(row[0])) if row else 0
        return found

    def headers(self, person: str) -> dict[str, str]:
        found = next(each for each in RAW["people"] if each["id"] == person)
        token = mint(self.key, claims(sub=str(person), email=found["email"], name=found["display_name"]))
        return {"Authorization": f"Bearer {token}"}


@contextmanager
def seeded_database(database: Database) -> Iterator[str]:
    with database.admin() as admin:
        admin.execute(f"CREATE DATABASE {SEEDED}")
    try:
        bootstrap(database, SEEDED)
        migrate(database, name=SEEDED)
        yield SEEDED
    finally:
        with database.admin() as admin:
            admin.execute(f"DROP DATABASE {SEEDED} WITH (FORCE)")


def environment(database: Database, name: str) -> dict[str, str]:
    return {
        "CELLSCRIBE_ENVIRONMENT": "test",
        "CELLSCRIBE_DATABASE_HOST": database.host,
        "CELLSCRIBE_DATABASE_PORT": str(database.port),
        "CELLSCRIBE_DATABASE_NAME": name,
        "CELLSCRIBE_POSTGRES_USER": SUPERUSER,
        "CELLSCRIBE_POSTGRES_PASSWORD": database.passwords[SUPERUSER],
        "CELLSCRIBE_OIDC_ISSUER": ISSUER,
    }


def seeded_app(database: Database, name: str, key: SigningKey) -> FastAPI:
    def load() -> AccessRuntime:
        settings = login(database).model_copy(update={"name": name})
        engine = create_database_engine(settings, pool_size=1, max_overflow=0)
        return build_runtime(SETTINGS, engine, KeyServer([key]).transport())

    return create_app(Settings(environment="test", trusted_forwarders=()), load)


# Seed test helpers: a throwaway database beside the shared one, the loader's variables and an app on it.
