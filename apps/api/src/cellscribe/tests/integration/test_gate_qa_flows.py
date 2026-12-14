from pathlib import Path

import pytest

from cellscribe.integrations.storage.keys import workspace_key
from cellscribe.modules.intake.gate.settings import GateSettings
from cellscribe.tests.fake_clamd import built_test_virus
from cellscribe.tests.integration.gate_tools import (
    Case,
    Sent,
    attachments,
    audit_detail,
    deliver,
    events_of,
    holds,
    jobs_named,
    mail,
    new_case,
    outcome,
    put,
    run_once,
)
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

BIDI = chr(0x202E)
CSV = b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n"


@pytest.fixture
def case(database: Database, tmp_path: Path) -> Case:
    return new_case(database, tmp_path)


def test_gate_qa_subject_and_body_are_capped_and_escaped(case: Case) -> None:
    found = mail(subject="Cells" + BIDI + "s" * 2000)
    found.set_content("Line" + BIDI + " " + "x" * 30_000)
    stored = deliver(case, found.as_bytes())
    with case.database.admin() as admin:
        _, subject, _, body, _ = outcome(admin, stored.message_id)
    assert isinstance(subject, str)
    assert isinstance(body, str)
    assert BIDI not in subject + body
    assert len(subject) <= 998 + 40
    assert len(body) <= 20_000 + 40


def test_gate_qa_the_audit_detail_holds_no_address_subject_or_body(case: Case) -> None:
    stored = deliver(case, mail().as_bytes(), Sent(auth=""))
    with case.database.admin() as admin:
        events = audit_detail(admin, case.workspace, stored.message_id)
    flat = str(events)
    for secret in ("ops@operator.example", "Week 46", "Drop rate", "7700"):
        assert secret not in flat


def test_gate_qa_a_raw_key_of_another_workspace_is_never_read(case: Case, database: Database) -> None:
    other = new_case(database, case.root)
    foreign = put(other, mail(subject="Secret other tenant").as_bytes())
    stored = put(case, mail().as_bytes())
    with database.admin() as admin:
        admin.execute(
            "UPDATE intake.mail_message SET raw_key = %s WHERE id = %s",
            (foreign.key.value, stored.message_id),
        )
    run_once(case)
    with database.admin() as admin:
        assert outcome(admin, stored.message_id)[0] is None
        assert holds(admin, stored.message_id) == []
        assert jobs_named(admin, case.workspace, "agent") == []


def test_gate_qa_the_allowlist_of_another_workspace_does_not_allow(case: Case, database: Database) -> None:
    empty = new_case(database, case.root, allowed=())
    stored = deliver(empty, mail().as_bytes())
    with database.admin() as admin:
        assert holds(admin, stored.message_id) == [["sender_not_allowed"]]


def test_gate_qa_each_workspace_has_its_own_sender_bucket(case: Case, database: Database) -> None:
    limits = GateSettings(sender_limit=1, workspace_limit=100)
    other = new_case(database, case.root)
    first = deliver(case, mail().as_bytes(), limits=limits)
    second = deliver(other, mail().as_bytes(), limits=limits)
    with database.admin() as admin:
        assert outcome(admin, first.message_id)[0] == "pass"
        assert outcome(admin, second.message_id)[0] == "pass"


def test_gate_qa_forged_mail_does_not_use_up_the_real_senders_limit(case: Case) -> None:
    limits = GateSettings(sender_limit=1, workspace_limit=100)
    for _ in range(3):
        deliver(case, mail().as_bytes(), Sent(auth=""), limits=limits)
    good = deliver(case, mail().as_bytes(), limits=limits)
    with case.database.admin() as admin:
        assert outcome(admin, good.message_id)[0] == "pass"


def test_gate_qa_a_very_deep_nesting_is_held_and_never_crashes(case: Case) -> None:
    depth = 1500
    head = b"From: ops@operator.example\r\nSubject: deep\r\nMIME-Version: 1.0\r\n"
    parts = b""
    for n in range(depth):
        parts += b'Content-Type: multipart/mixed; boundary="b%d"\r\n\r\n--b%d\r\n' % (n, n)
    stored = deliver(case, head + parts + b"Content-Type: text/plain\r\n\r\nhi\r\n")
    with case.database.admin() as admin:
        assert outcome(admin, stored.message_id)[0] == "quarantine"
        assert holds(admin, stored.message_id) == [["archive_limits"]]


def test_gate_qa_an_infected_second_file_keeps_the_hold_and_deletes_only_the_infected(case: Case) -> None:
    found = mail()
    found.add_attachment(CSV, maintype="text", subtype="csv", filename="a.csv")
    virus = built_test_virus()
    found.add_attachment(virus, maintype="application", subtype="octet-stream", filename="b.csv")
    stored = deliver(case, found.as_bytes())
    with case.database.admin() as admin:
        rows = attachments(admin, stored.message_id)
    assert [(r[0], r[4], r[6]) for r in rows] == [("a.csv", "allowed", True), ("b.csv", "infected", False)]
    key = workspace_key(case.workspace, "mail", str(stored.message_id), "attachment-2")
    assert not (case.root / key.value).exists()


def test_gate_qa_the_object_key_never_carries_the_file_name(case: Case) -> None:
    found = mail()
    found.add_attachment(CSV, maintype="text", subtype="csv", filename="../../etc/passwd.csv")
    stored = deliver(case, found.as_bytes())
    with case.database.admin() as admin:
        row = admin.execute(
            "SELECT name, object_key FROM intake.attachment WHERE message_id = %s", (stored.message_id,)
        ).fetchone()
    assert row is not None
    assert "passwd" not in str(row[1])
    assert ".." not in str(row[0])
    assert str(case.workspace) in str(row[1])


def test_gate_qa_a_hold_writes_one_event_and_a_pass_none(case: Case) -> None:
    held = deliver(case, mail().as_bytes(), Sent(auth=""))
    passed = deliver(case, mail().as_bytes())
    with case.database.admin() as admin:
        assert events_of(admin, case.workspace, held.message_id) == 1
        assert events_of(admin, case.workspace, passed.message_id) == 0


# QA flow tests for the gate: limits, tenancy, escaping, nesting and file handling.
