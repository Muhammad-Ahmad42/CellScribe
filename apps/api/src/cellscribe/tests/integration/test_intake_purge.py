import psycopg
import pytest

from cellscribe.tests.integration.harness import Database, migrate
from cellscribe.tests.integration.migration_tools import Chain, add_chain, scratch_database

pytestmark = pytest.mark.integration

BULK = (
    "INSERT INTO intake.mail_message (id, workspace_id, thread_id, mailbox_id, internet_message_id, "
    "from_addr, received_at, auth, raw_key, body_masked) SELECT gen_random_uuid(), %s, %s, %s, 'bulk-' || n, "
    "'a@b.c', now() - interval '100 days', '{}', 'r', 'x' FROM generate_series(1, 10000) n"
)
PURGE = "SELECT intake.purge_message_text()"


def as_login(database: Database, login: str, name: str) -> psycopg.Connection[tuple[object, ...]]:
    return psycopg.connect(
        host=database.host,
        port=database.port,
        user=login,
        password=database.passwords[login],
        dbname=name,
        autocommit=True,
    )


def check_outcome(database: Database, name: str, chains: tuple[Chain, Chain, Chain]) -> None:
    old, held, fresh = chains
    with database.admin(name) as admin:
        query = (
            "SELECT body_masked IS NULL, body_removed_at IS NOT NULL FROM intake.mail_message WHERE id = %s"
        )
        assert admin.execute(query, (old.message,)).fetchone() == (True, True)
        assert admin.execute(query, (held.message,)).fetchone() == (False, False)
        assert admin.execute(query, (fresh.message,)).fetchone() == (False, False)
        left = admin.execute(
            "SELECT count(*) FROM intake.mail_message WHERE body_masked IS NOT NULL"
        ).fetchone()
        assert left == (2,)
        events = admin.execute(
            "SELECT count(*) FROM audit.platform_event WHERE action = 'retention.purged'"
        ).fetchone()
        assert events == (2,)


def test_the_message_text_purge_skips_held_workspaces_and_stops_at_its_batch(database: Database) -> None:
    with scratch_database(database) as name:
        migrate(database, "head", name)
        with database.admin(name) as admin:
            old, held, fresh = (
                add_chain(admin, age="100 days"),
                add_chain(admin, age="100 days"),
                add_chain(admin),
            )
            for chain in (old, held, fresh):
                admin.execute(
                    "UPDATE intake.mail_message SET body_masked = 'text' WHERE id = %s", (chain.message,)
                )
            hold = (
                "UPDATE core.workspace SET settings = settings || '{\"retention_hold\": true}' WHERE id = %s"
            )
            admin.execute(hold, (held.workspace,))
            admin.execute(BULK, (old.workspace, old.thread, old.mailbox))
        with as_login(database, "cs_scheduler", name) as scheduler:
            rows = [scheduler.execute(PURGE).fetchone() for _ in range(3)]
        assert rows == [(10000,), (1,), (0,)]
        for login in ("cs_app", "cs_support", "cs_operator"):
            with (
                as_login(database, login, name) as other,
                pytest.raises(psycopg.errors.InsufficientPrivilege),
            ):
                other.execute(PURGE)
        check_outcome(database, name, (old, held, fresh))


# Batch 5.1 purge: old masked text goes, held and fresh text stay, one batch a call, scheduler only.
