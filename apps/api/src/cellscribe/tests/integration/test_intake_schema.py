import psycopg
import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.migration_tools import add_chain, new_workspace

pytestmark = pytest.mark.integration

COLUMNS = {
    ("intake.file", "replaces_load_id"): ("uuid", "YES", None),
    ("intake.file", "job_id"): ("bigint", "YES", None),
    ("intake.file", "failure_trace"): ("text", "YES", None),
    ("intake.mail_message", "subject"): ("text", "YES", None),
    ("intake.mail_message", "from_name"): ("text", "YES", None),
    ("intake.mail_message", "envelope_to"): ("text", "YES", None),
    ("intake.mail_message", "body_masked"): ("text", "YES", None),
    ("intake.mail_message", "body_removed_at"): ("timestamp with time zone", "YES", None),
    ("intake.attachment", "verdict"): ("text", "YES", None),
    ("intake.attachment", "threat_name"): ("text", "YES", None),
    ("intake.file_rule_set", "workspace_id"): ("uuid", "NO", None),
    ("intake.file_rule_set", "version"): ("integer", "NO", "1"),
    ("intake.file_rule_set", "updated_by"): ("uuid", "YES", None),
    ("intake.file_rule_set", "updated_at"): ("timestamp with time zone", "NO", "now()"),
}
VERDICTS = ("allowed", "type_not_allowed", "too_large", "infected", "archive_limits", "not_checked")
LOAD_FK = "FOREIGN KEY (workspace_id, replaces_load_id) REFERENCES intake.load(workspace_id, id)"


def test_columns_types_nullability_and_defaults(database: Database) -> None:
    found = {}
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT table_schema || '.' || table_name, column_name, data_type, is_nullable, column_default "
            "FROM information_schema.columns WHERE table_schema = 'intake'"
        ).fetchall()
        for table, column, kind, nullable, default in rows:
            found[(table, column)] = (kind, nullable, default)
        for key, expected in COLUMNS.items():
            assert found[key] == expected, key
        assert ("intake.file_rule", "version") not in found


def test_indexes_foreign_key_and_constraints_exist(database: Database) -> None:
    with database.admin() as admin:
        found = admin.execute("SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'intake'")
        indexes = {str(name): str(definition) for name, definition in found.fetchall()}
        assert "WHERE (kind = 'upload'::text)" in indexes["source_one_upload"]
        assert "UNIQUE" in indexes["source_one_upload"]
        assert "(workspace_id, job_id) WHERE (job_id IS NOT NULL)" in indexes["file_by_job"]
        rows = admin.execute("SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint").fetchall()
        defs = {str(name): str(definition) for name, definition in rows}
        assert defs["file_replaces_load"] == LOAD_FK
        assert "body_masked) <= 20000" in defs["mail_message_body_masked"]
        assert "length(envelope_to) >= 3" in defs["mail_message_envelope_to"]
        assert "length(envelope_to) <= 254" in defs["mail_message_envelope_to"]
        for verdict in VERDICTS:
            assert f"'{verdict}'" in defs["attachment_verdict"]
        assert defs["attachment_verdict"].count("::text") == len(VERDICTS)


def _refuses(
    admin: psycopg.Connection[tuple[object, ...]], error: type[Exception], statement: str, *args: object
) -> None:
    with pytest.raises(error):
        admin.execute(statement, args)


def test_attachment_verdict_and_threat_rules(database: Database) -> None:
    with database.admin() as admin:
        chain = add_chain(admin)
        update = "UPDATE intake.attachment SET verdict = %s, threat_name = %s WHERE id = %s"
        for verdict in VERDICTS:
            admin.execute(
                update, (verdict, "Eicar-Test" if verdict == "infected" else None, chain.attachment)
            )
        for bad in ("bogus", "Allowed", ""):
            _refuses(admin, psycopg.errors.CheckViolation, update, bad, None, chain.attachment)
        _refuses(admin, psycopg.errors.CheckViolation, update, "allowed", "Eicar", chain.attachment)
        _refuses(admin, psycopg.errors.CheckViolation, update, "infected", "bad name!", chain.attachment)
        _refuses(admin, psycopg.errors.CheckViolation, update, "infected", "x" * 129, chain.attachment)


def test_message_file_and_source_limits(database: Database) -> None:
    with database.admin() as admin:
        one, other = add_chain(admin), add_chain(admin)
        msg = "UPDATE intake.mail_message SET {} = %s WHERE id = %s"
        for column, longest in (
            ("body_masked", 20000),
            ("subject", 998),
            ("from_name", 256),
            ("envelope_to", 254),
        ):
            admin.execute(msg.format(column), ("x" * longest, one.message))
            _refuses(
                admin, psycopg.errors.CheckViolation, msg.format(column), "x" * (longest + 1), one.message
            )
        _refuses(admin, psycopg.errors.CheckViolation, msg.format("envelope_to"), "ab", one.message)
        file = "UPDATE intake.file SET {} = %s WHERE id = %s"
        admin.execute(file.format("job_id"), (1, one.file))
        _refuses(admin, psycopg.errors.CheckViolation, file.format("job_id"), 0, one.file)
        admin.execute(file.format("failure_trace"), ("0123456789abcdef" * 2, one.file))
        for bad in ("A" * 32, "a" * 31, "g" * 32):
            _refuses(admin, psycopg.errors.CheckViolation, file.format("failure_trace"), bad, one.file)
        admin.execute(file.format("replaces_load_id"), (one.load, one.file))
        _refuses(
            admin, psycopg.errors.ForeignKeyViolation, file.format("replaces_load_id"), other.load, one.file
        )


def test_one_upload_source_per_workspace(database: Database) -> None:
    with database.admin() as admin:
        one = add_chain(admin)
        _refuses(
            admin,
            psycopg.errors.UniqueViolation,
            "INSERT INTO intake.source (id, workspace_id, kind, name) VALUES (%s, %s, 'upload', 'Again')",
            uuid7(),
            one.workspace,
        )
        admin.execute(
            "INSERT INTO intake.source (id, workspace_id, kind, name) VALUES (%s, %s, 'mailbox', 'M1')",
            (uuid7(), one.workspace),
        )
        admin.execute(
            "INSERT INTO intake.source (id, workspace_id, kind, name) VALUES (%s, %s, 'mailbox', 'M2')",
            (uuid7(), one.workspace),
        )


def test_one_version_for_the_rule_set_and_row_audit(database: Database) -> None:
    with database.admin() as admin:
        ws = new_workspace(admin)
        admin.execute("INSERT INTO intake.file_rule_set (workspace_id) VALUES (%s)", (ws,))
        _refuses(
            admin,
            psycopg.errors.UniqueViolation,
            "INSERT INTO intake.file_rule_set (workspace_id) VALUES (%s)",
            ws,
        )
        _refuses(
            admin,
            psycopg.errors.CheckViolation,
            "UPDATE intake.file_rule_set SET version = 0 WHERE workspace_id = %s",
            ws,
        )
        admin.execute("UPDATE intake.file_rule_set SET version = 2 WHERE workspace_id = %s", (ws,))
        found = admin.execute(
            "SELECT action, target FROM audit.event WHERE workspace_id = %s ORDER BY seq", (ws,)
        ).fetchall()
        assert found == [
            ("intake.file_rule_set.insert", f"intake.file_rule_set:{ws}"),
            ("intake.file_rule_set.update", f"intake.file_rule_set:{ws}"),
        ]
        trigger = admin.execute(
            "SELECT tgname FROM pg_trigger "
            "WHERE tgrelid = 'intake.file_rule_set'::regclass AND NOT tgisinternal"
        ).fetchall()
        assert trigger == [("file_rule_set_row_audit",)]
        old = admin.execute(
            "SELECT count(*) FROM pg_trigger "
            "WHERE tgrelid = 'intake.file_rule'::regclass AND tgname = 'file_rule_row_audit'"
        ).fetchone()
        assert old == (1,)


# Batch 5.1 schema: new columns, checks, the foreign key, indexes and row audit, by catalogue and by refusal.
