from collections.abc import Iterator
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.p52_tools import ENTRY, World, add_world, login, migrated_scratch

pytestmark = pytest.mark.integration

LOCAL = (
    "SELECT ((now() AT TIME ZONE %s) - interval '3 hours')::time::text, "
    "to_char(((now() AT TIME ZONE %s) - interval '3 hours')::date, 'YYYY-MM-DD')"
)
JOBS = "SELECT payload, dedupe_key, workspace_id, kind FROM core.job WHERE kind = %s AND payload ->> %s = %s"


@pytest.fixture(scope="module")
def scratch(database: Database) -> Iterator[str]:
    with migrated_scratch(database) as name:
        yield name


def sweep(database: Database, scratch: str, name: str) -> int:
    with login(database, "cs_scheduler", scratch) as scheduler:
        row = scheduler.execute(f"SELECT intake.{name}()").fetchone()
    assert row is not None
    return int(str(row[0]))


def source_days(admin: Admin, source: UUID) -> list[str]:
    rows = admin.execute(JOBS, ("expected_report_check", "source_id", str(source))).fetchall()
    payloads = [row[0] for row in rows if isinstance(row[0], dict)]
    return sorted(str(payload["day"]) for payload in payloads)


def due_world(admin: Admin, zone: str, arrival_zone: str | None = None) -> tuple[World, str]:
    world = add_world(admin)
    admin.execute("UPDATE core.workspace SET time_zone = %s WHERE id = %s", (zone, world.workspace))
    arrival, day = admin.execute(LOCAL, (arrival_zone or zone, arrival_zone or zone)).fetchone() or ("", "")
    admin.execute("UPDATE intake.source SET usual_arrival = %s WHERE id = %s", (arrival, world.source))
    return world, str(day)


def test_a_due_source_gets_one_check_with_its_day_and_never_a_second(
    database: Database, scratch: str
) -> None:
    with database.admin(scratch) as admin:
        world, day = due_world(admin, "UTC")
    assert sweep(database, scratch, "due_report_checks") >= 1
    assert sweep(database, scratch, "due_report_checks") == 0
    with database.admin(scratch) as admin:
        rows = admin.execute(JOBS, ("expected_report_check", "source_id", str(world.source))).fetchall()
    assert len(rows) == 1
    payload, key, workspace, kind = rows[0]
    assert payload == {"source_id": str(world.source), "day": day}
    assert key == f"{world.workspace}:expected_report_check:{world.source}:{day}"
    assert (workspace, kind) == (world.workspace, "expected_report_check")


@pytest.mark.parametrize(
    ("zone", "arrival_zone"),
    [
        ("Asia/Karachi", None),
        ("Pacific/Auckland", None),
        ("America/Los_Angeles", None),
        ("Asia/Karachi", "Pacific/Auckland"),
    ],
)
def test_the_due_time_follows_the_zone_in_force_on_the_day(
    database: Database, scratch: str, zone: str, arrival_zone: str | None
) -> None:
    with database.admin(scratch) as admin:
        world, day = due_world(admin, zone, arrival_zone)
        if arrival_zone is not None:
            admin.execute(
                "INSERT INTO core.workspace_zone (workspace_id, time_zone, effective_on) "
                "VALUES (%s, %s, current_date - 30)",
                (world.workspace, arrival_zone),
            )
    sweep(database, scratch, "due_report_checks")
    with database.admin(scratch) as admin:
        assert source_days(admin, world.source) == [day]


def test_a_zone_that_starts_later_does_not_apply_yet(database: Database, scratch: str) -> None:
    with database.admin(scratch) as admin:
        world, day = due_world(admin, "UTC")
        admin.execute(
            "INSERT INTO core.workspace_zone (workspace_id, time_zone, effective_on) "
            "VALUES (%s, 'Asia/Karachi', current_date + 5)",
            (world.workspace,),
        )
    sweep(database, scratch, "due_report_checks")
    with database.admin(scratch) as admin:
        assert source_days(admin, world.source) == [day]


def test_paused_and_unscheduled_sources_get_no_check(database: Database, scratch: str) -> None:
    with database.admin(scratch) as admin:
        paused, _ = due_world(admin, "UTC")
        admin.execute("UPDATE intake.source SET paused_at = now() WHERE id = %s", (paused.source,))
        unscheduled, _ = due_world(admin, "UTC")
        admin.execute("UPDATE intake.source SET usual_arrival = NULL WHERE id = %s", (unscheduled.source,))
        new, _ = due_world(admin, "UTC")
        admin.execute("UPDATE intake.source SET created_at = now() WHERE id = %s", (new.source,))
        admin.execute("UPDATE intake.source SET usual_arrival = '23:59' WHERE id = %s", (new.source,))
    sweep(database, scratch, "due_report_checks")
    with database.admin(scratch) as admin:
        assert source_days(admin, paused.source) == []
        assert source_days(admin, unscheduled.source) == []
        assert source_days(admin, new.source) == []


def test_an_unknown_zone_skips_its_workspace_and_no_other(database: Database, scratch: str) -> None:
    with database.admin(scratch) as admin:
        broken, _ = due_world(admin, "UTC")
        admin.execute("UPDATE core.workspace SET time_zone = 'Mars/Base' WHERE id = %s", (broken.workspace,))
        good, day = due_world(admin, "UTC")
    sweep(database, scratch, "due_report_checks")
    with database.admin(scratch) as admin:
        assert source_days(admin, broken.source) == []
        assert source_days(admin, good.source) == [day]


def stalled_world(admin: Admin, state: str, job: str | None) -> World:
    world = add_world(admin)
    job_id = None
    if job is not None:
        failed = "now()" if job == "dead" else None
        row = admin.execute(ENTRY + " RETURNING id", (world.workspace, f"k-{uuid7()}", failed)).fetchone()
        job_id = None if row is None else row[0]
        if job == "done":
            admin.execute("UPDATE core.job SET done_at = now() WHERE id = %s", (job_id,))
    admin.execute("UPDATE intake.file SET state = %s, job_id = %s WHERE id = %s", (state, job_id, world.file))
    return world


def test_stalled_files_enqueue_one_settle_job_for_each_dead_lettered_unsettled_file(
    database: Database, scratch: str
) -> None:
    with database.admin(scratch) as admin:
        stalled = [stalled_world(admin, state, "dead") for state in ("received", "checking", "loading")]
        quiet = [
            stalled_world(admin, "loaded", "dead"),
            stalled_world(admin, "failed", "dead"),
            stalled_world(admin, "loading", "live"),
            stalled_world(admin, "loading", "done"),
            stalled_world(admin, "loading", None),
        ]
        job_ids = {
            w.file: admin.execute("SELECT job_id FROM intake.file WHERE id = %s", (w.file,)).fetchone()
            for w in stalled
        }
    assert sweep(database, scratch, "stalled_files") == 3
    assert sweep(database, scratch, "stalled_files") == 0
    with database.admin(scratch) as admin:
        for world in stalled:
            rows = admin.execute(JOBS, ("file_settle", "file_id", str(world.file))).fetchall()
            assert len(rows) == 1
            job = job_ids[world.file]
            assert job is not None
            assert rows[0][0] == {"file_id": str(world.file), "job_id": job[0]}
            assert rows[0][1] == f"{world.workspace}:file_settle:{world.file}:{job[0]}"
            assert rows[0][2] == world.workspace
        for world in quiet:
            assert admin.execute(JOBS, ("file_settle", "file_id", str(world.file))).fetchall() == []


# Batch 5.2 sweeps: due report checks by zone and stalled files settled once, as the scheduler login.
