import re
from datetime import timedelta
from typing import Any

import psycopg
import pytest

from cellscribe.modules.analysis.catalogue.start_rows import CAUSES, SIGNATURES
from cellscribe.seed.command import SeedRefusedError, run
from cellscribe.tests.integration.seed_compare import differences, same_time
from cellscribe.tests.integration.seed_tools import EXPECTED, RAW, Loaded, environment

pytestmark = pytest.mark.integration

TOLERANCE = timedelta(seconds=90)
TIER_PATH = re.compile(r".*/(capabilities|flags/[a-z_0-9]+)$")
KNOWN_ME_V1 = "the API serves the MVP release tier; the v1 fixtures differ in capabilities and flags only"
CHECK = "SELECT reason FROM audit.verify_and_anchor(%s, %s, NULL, NULL)"


def live_me(loaded: Loaded, expected: dict[str, Any]) -> dict[str, Any]:
    body: dict[str, Any] = loaded.client.get("/v1/me", headers=loaded.headers(expected["user"]["id"])).json()
    return body


def test_the_loader_writes_every_record_once_and_a_second_run_changes_nothing(loaded: Loaded) -> None:
    spaces = len(RAW["workspaces"])
    catalogue = {"cause_types": len(CAUSES) * spaces, "fault_signatures": len(SIGNATURES) * spaces}
    seed_counts = {table: len(RAW[table]) if table in RAW else catalogue[table] for table in loaded.added}
    assert loaded.added == seed_counts
    assert set(catalogue) <= set(seed_counts)
    before = loaded.counts()
    assert {table: before[table] for table in seed_counts} == seed_counts
    assert before["events"] == len(RAW["workspaces"]) + len(RAW["sources"])
    assert run(environment(loaded.database, loaded.name)) == dict.fromkeys(seed_counts, 0)
    assert loaded.counts() == before


@pytest.mark.parametrize("fixture", ["managerMvp", "orgAdminMvp"])
def test_me_equals_the_mock_answer_of_the_same_tier(loaded: Loaded, fixture: str) -> None:
    expected = EXPECTED["me"][fixture]
    assert differences(live_me(loaded, expected), expected) == []


@pytest.mark.parametrize("fixture", ["managerV1", "orgAdmin"])
def test_me_differs_from_the_v1_mock_only_in_tier_dependent_values(loaded: Loaded, fixture: str) -> None:
    expected = EXPECTED["me"][fixture]
    found = differences(live_me(loaded, expected), expected)
    assert found, KNOWN_ME_V1
    assert [line for line in found if not TIER_PATH.match(line.split(":")[0])] == []


def test_the_seeded_people_hold_the_roles_and_workspaces_of_the_fixtures(loaded: Loaded) -> None:
    aziz = live_me(loaded, EXPECTED["me"]["managerMvp"])
    assert [(each["name"], each["role"], each["time_zone"]) for each in aziz["workspaces"]] == [
        ("North region", "Manager", "Asia/Riyadh"),
        ("South region", "Viewer", "Asia/Riyadh"),
    ]
    layla = live_me(loaded, EXPECTED["me"]["orgAdminMvp"])
    assert layla["organisations"][0]["is_admin"] is True
    assert [each["role"] for each in layla["workspaces"]] == ["Workspace admin"]


def test_pending_invitations_hold_no_token_and_expire_after_now(loaded: Loaded) -> None:
    with loaded.database.admin(loaded.name) as admin:
        rows = admin.execute("SELECT token_hash IS NULL, expires_at > now() FROM core.invitation").fetchall()
    assert rows == [(True, True)] * len(RAW["invitations"])


def test_the_seeded_people_carry_a_seed_subject_and_no_password(loaded: Loaded) -> None:
    with loaded.database.admin(loaded.name) as admin:
        rows = admin.execute("SELECT idp_subject = id::text FROM core.app_user").fetchall()
    assert rows == [(True,)] * len(RAW["people"])


def test_the_job_ids_are_the_fixtures_and_the_next_job_follows_them(loaded: Loaded) -> None:
    with loaded.database.admin(loaded.name) as admin:
        found = admin.execute("SELECT array_agg(id ORDER BY id) FROM core.job").fetchone()
        nxt = admin.execute("SELECT nextval(pg_get_serial_sequence('core.job', 'id'))").fetchone()
    assert (found or [None])[0] == sorted(job["id"] for job in RAW["jobs"])
    assert int(str((nxt or [0])[0])) > max(job["id"] for job in RAW["jobs"])


def test_the_clock_shift_keeps_the_screens_ages(loaded: Loaded) -> None:
    with loaded.database.admin(loaded.name) as admin:
        row = admin.execute("SELECT created_at::text FROM core.job WHERE id = 1838").fetchone()
    expected = next(job for job in RAW["jobs"] if job["id"] == 1838)["created_at"]
    assert same_time(str((row or [""])[0]), expected, loaded.offset, TOLERANCE)


def test_the_loader_refuses_outside_development_and_test(loaded: Loaded) -> None:
    with pytest.raises(SeedRefusedError):
        run({**environment(loaded.database, loaded.name), "CELLSCRIBE_ENVIRONMENT": "production"})


def test_every_seeded_chain_passes_the_nightly_check(loaded: Loaded) -> None:
    chains = [("event", space["id"]) for space in RAW["workspaces"]]
    chains += [("org_event", org["id"]) for org in RAW["organisations"]] + [("platform_event", "platform")]
    login = "cs_scheduler"
    with psycopg.connect(
        host=loaded.database.host,
        port=loaded.database.port,
        user=login,
        password=loaded.database.passwords[login],
        dbname=loaded.name,
    ) as connection:
        found = [connection.execute(CHECK, chain).fetchone() for chain in chains]
        connection.rollback()
    assert found == [(None,)] * len(chains)


# The seed in a throwaway database: counts, a second run, /v1/me, keys, the clock and clean audit chains.
