import asyncio
from email.message import EmailMessage
from pathlib import Path
from uuid import UUID

import pytest

from cellscribe.core.jobs.registry import JobSubject
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.intake.gate.jobs import gate_subjects
from cellscribe.modules.intake.gate.message import MAX_PARTS
from cellscribe.tests.integration.gate_tools import (
    Case,
    Sent,
    attachments,
    audit_detail,
    deliver,
    enqueue_gate,
    holds,
    jobs_named,
    mail,
    new_case,
    outcome,
    put,
    run_once,
)
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.job_tools import job_row

pytestmark = pytest.mark.integration

CSV = b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n"
BAD_AUTH = Sent(auth="")


@pytest.fixture
def case(database: Database, tmp_path: Path) -> Case:
    return new_case(database, tmp_path)


def with_csv() -> bytes:
    found = mail()
    found.add_attachment(CSV, maintype="text", subtype="csv", filename="kpis.csv")
    return found.as_bytes()


def test_scanner_down_never_passes_and_defers_the_job(case: Case) -> None:
    stored = put(case, with_csv())
    assert run_once(case, mode="close")
    with case.database.admin() as admin:
        assert outcome(admin, stored.message_id)[0] is None
        assert attachments(admin, stored.message_id) == []
        assert jobs_named(admin, case.workspace, "agent") == []
        jobs = admin.execute("SELECT id FROM core.job WHERE kind = %s", (case.kind,)).fetchall()
    _, delay, done, failed, *_ = job_row(case.database, int(str(jobs[0][0])))
    assert (done, failed) == (False, False)
    assert delay is not None
    assert str(delay) != "0:00:00"


def test_a_scanner_that_stays_down_for_a_day_holds_the_message(case: Case) -> None:
    stored = deliver(case, with_csv(), Sent(age="25 hours"), mode="close")
    with case.database.admin() as admin:
        assert outcome(admin, stored.message_id)[0] == "quarantine"
        assert holds(admin, stored.message_id) == [["scan_unavailable"]]
        assert attachments(admin, stored.message_id)[0][3:] == ("not_scanned", "not_checked", None, False)
        assert jobs_named(admin, case.workspace, "agent") == []


def test_running_the_job_twice_makes_one_hold_and_one_notice(case: Case) -> None:
    stored = deliver(case, mail().as_bytes(), BAD_AUTH)
    enqueue_gate(case.database, case.workspace, case.kind, stored.message_id, dedupe="second-try")
    assert run_once(case)
    with case.database.admin() as admin:
        assert len(holds(admin, stored.message_id)) == 1
        assert len(jobs_named(admin, case.workspace, "notify")) == 1
        assert [a for a, _ in audit_detail(admin, case.workspace, stored.message_id)] == ["email.held"]


def test_a_passed_message_makes_one_agent_job_when_run_twice(case: Case) -> None:
    stored = deliver(case, mail().as_bytes())
    enqueue_gate(case.database, case.workspace, case.kind, stored.message_id, dedupe="second-try")
    assert run_once(case)
    with case.database.admin() as admin:
        assert jobs_named(admin, case.workspace, "agent") == [{"message_id": str(stored.message_id)}]


def test_the_job_never_reads_another_workspaces_message(
    case: Case, database: Database, tmp_path: Path
) -> None:
    other = new_case(database, tmp_path)
    foreign = put(other, mail().as_bytes())
    enqueue_gate(database, case.workspace, case.kind, foreign.message_id)
    assert run_once(case)
    with database.admin() as admin:
        assert outcome(admin, foreign.message_id) == (None, None, None, None, False)
        assert jobs_named(admin, case.workspace, "agent") == []


def test_a_message_with_too_many_parts_is_held_as_archive_limits(case: Case) -> None:
    found = EmailMessage()
    found["From"] = "Ops <ops@operator.example>"
    found["Subject"] = "Many files"
    found.set_content("see attached")
    for number in range(MAX_PARTS + 1):
        found.add_attachment(b"x", maintype="application", subtype="octet-stream", filename=f"{number}.bin")
    stored = deliver(case, found.as_bytes())
    with case.database.admin() as admin:
        assert holds(admin, stored.message_id) == [["archive_limits"]]
        assert outcome(admin, stored.message_id)[1:3] == (None, None)


async def subjects_of(case: Case, ids: dict[int, dict[str, UUID]]) -> object:
    async with (
        sessions(case.database, "cs_app") as pool,
        open_transaction(pool, workspace_id=case.workspace, user_id=None) as session,
    ):
        return await gate_subjects(session, ids)


def test_the_job_list_shows_an_email_of_this_workspace_only(
    case: Case, database: Database, tmp_path: Path
) -> None:
    mine = put(case, mail().as_bytes())
    theirs = put(new_case(database, tmp_path), mail().as_bytes())
    found = asyncio.run(
        subjects_of(case, {1: {"message_id": mine.message_id}, 2: {"message_id": theirs.message_id}})
    )
    assert found == {1: JobSubject(target_kind="email", target_id=mine.message_id)}


# Gate tests for the job: scanner down, repeats, other workspaces, limits and the job list.
