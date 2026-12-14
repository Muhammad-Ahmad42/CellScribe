import pytest

from cellscribe.modules.intake.hook.parse import parse_headers
from cellscribe.tests.integration.harness import Database, migrate
from cellscribe.tests.integration.migration_tools import scratch_database

pytestmark = pytest.mark.integration

RAW = (
    b"Message-ID: <a@b.c>\r\nFrom: Jo <jo@sender.example>\r\n"
    b"Subject: Call me on +44 7700 900123, IMSI 310150123456789\r\n\r\nbody"
)
READ = "SELECT has_column_privilege('cs_support', 'intake.mail_message', %s, 'SELECT')"


def test_security51_the_stored_headers_keep_no_raw_subject_or_sender_text() -> None:
    kept = parse_headers(RAW).headers
    assert not {"subject", "from", "sender"} & set(kept)
    assert "7700" not in " ".join(kept.values())


def test_security51_support_cannot_read_the_headers_column(database: Database) -> None:
    with scratch_database(database) as name:
        migrate(database, "head", name)
        with database.admin(name) as admin:
            body = admin.execute(READ, ("body_masked",)).fetchone()
            headers = admin.execute(READ, ("headers",)).fetchone()
    assert body == (False,)
    assert headers == (False,)


# Proves support cannot read raw subject or sender text through the mail headers.
