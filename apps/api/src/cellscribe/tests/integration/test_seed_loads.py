from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from typing import Any, cast

import pytest
from fastapi import FastAPI

from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.tests.integration.seed_compare import differences
from cellscribe.tests.integration.seed_tools import EXPECTED, RAW, Loaded

pytestmark = pytest.mark.integration

READS = EXPECTED["reads"]
WORKSPACE = READS["workspace"]
VIEWER = READS["viewer"]
OTHER = next(space["id"] for space in RAW["workspaces"] if space["id"] != WORKSPACE)
OTHER_ADMIN = next(
    each["person"]
    for each in RAW["memberships"]
    if each["workspace"] == OTHER and each["role"] == "workspace_admin"
)
KNOWN_GROUPS = "no cells are seeded, so every group counts 0 members where the mock counts 318, 214 and 187"
KNOWN_DAYS = {
    "cells_reported": "facts are 5.3's; the seed holds no kpi.cell_day rows",
    "cells_expected": "no site list is seeded, so the workspace has no expected cell count",
    "run": "the seed holds E1's runs, which E2's days name differently or not at all",
}


def read(loaded: Loaded, url: str, person: str = VIEWER, workspace: str = WORKSPACE) -> dict[str, Any]:
    found = loaded.client.get(f"/v1/workspaces/{workspace}{url}", headers=loaded.headers(person))
    assert found.status_code == 200, found.text
    body: dict[str, Any] = found.json()
    return body


def day_shift(loaded: Loaded) -> timedelta:
    return timedelta(days=(datetime.now(UTC).date() - datetime.fromisoformat(RAW["clock"]).date()).days)


def test_list_kpis_equals_the_mock_answer(loaded: Loaded) -> None:
    assert differences(read(loaded, "/kpis"), READS["listKpis"]) == []


def test_list_groups_differs_from_the_mock_only_in_member_counts(loaded: Loaded) -> None:
    live = read(loaded, "/groups")
    found = differences(live, READS["listGroups"])
    assert found, KNOWN_GROUPS
    assert all(line.split(":")[0].endswith("/cell_count") for line in found)
    assert [(each["id"], each["kind"], each["name"]) for each in live["data"]] == [
        (each["id"], each["kind"], each["name"]) for each in READS["listGroups"]["data"]
    ]


def test_list_load_days_differs_from_the_mock_only_in_the_named_fields(loaded: Loaded) -> None:
    live = read(loaded, "/load-days?limit=60")
    expected = READS["listLoadDays"]
    assert live["allowed_actions"] == expected["allowed_actions"]
    assert live["withheld_actions"] == expected["withheld_actions"]
    assert live["next_cursor"] == expected["next_cursor"]
    assert len(live["data"]) == len(expected["data"]) == 30
    seen: set[str] = set()
    for found, wanted in zip(live["data"], expected["data"], strict=True):
        moved = date.fromisoformat(wanted["day"]) + day_shift(loaded)
        assert found["day"] == moved.isoformat()
        seen |= {key for key in wanted if key != "day" and found[key] != wanted[key]}
    assert seen == set(KNOWN_DAYS)


def test_each_loaded_day_holds_the_four_files_and_the_mock_health_score(loaded: Loaded) -> None:
    for found, wanted in zip(
        read(loaded, "/load-days?limit=60")["data"], READS["listLoadDays"]["data"], strict=True
    ):
        assert (found["file_count"], found["health_score"]) == (wanted["file_count"], wanted["health_score"])


def test_f4_names_the_files_of_the_load_jobs(loaded: Loaded) -> None:
    jobs = {job["id"]: job for job in read(loaded, "/jobs", VIEWER)["data"]}
    expected = {job["id"]: job for job in EXPECTED["jobs"]["list"]}
    for job_id in ("1838", "1842", "1849"):
        assert jobs[job_id]["file"] == expected[job_id]["file"]
        assert jobs[job_id]["target"] == expected[job_id]["target"]
    assert jobs["1838"]["label"] == jobs["1842"]["label"] == "Load a file"


def test_the_seeded_files_and_loads_hold_the_states_f4_shows(loaded: Loaded) -> None:
    with loaded.database.admin(loaded.name) as admin:
        found = admin.execute(
            "SELECT f.name, f.state, f.failure_code, l.state, f.job_id FROM intake.file f "
            "LEFT JOIN intake.load l ON l.file_id = f.id "
            "WHERE f.name LIKE 'KPI\\_%\\_18Nov.xlsx' ORDER BY f.name"
        ).fetchall()
    assert found == [
        ("KPI_LTE_18Nov.xlsx", "failed", "attempts_exhausted", "failed", 1838),
        ("KPI_NR_18Nov.xlsx", "failed", "attempts_exhausted", "failed", 1842),
        ("KPI_TA_18Nov.xlsx", "failed", "attempts_exhausted", None, 1849),
    ]


def test_the_upload_source_has_one_current_map_with_the_catalogue_slots(
    loaded: Loaded, tmp_path: Path
) -> None:
    app = cast(FastAPI, loaded.client.app)
    app.state.storage = StorageRuntime(LocalStorage(tmp_path), LinkSigner(b"k" * 32))
    source = RAW["sources"][0]["id"]
    body = read(loaded, f"/sources/{source}/column-map")
    assert body["version"] == 1
    assert body["vendor_pack"]["code"] == "huawei_nr_daily"
    slots = {each["target"]["slot"] for each in body["columns"] if each["target"] and each["target"]["slot"]}
    assert slots == {kpi["slot"] for kpi in RAW["kpis"]} - {4}


def test_a_loaded_day_reads_back_with_its_stored_score_and_files(loaded: Loaded) -> None:
    load = next(each for each in RAW["loads"] if each["first_day"] == READS["listLoadDays"]["data"][0]["day"])
    body = read(loaded, f"/loads/{load['id']}")
    assert body["health_score"] == READS["listLoadDays"]["data"][0]["health_score"]
    assert len([each for each in body["files"] if each["state"] == "loaded"]) == 4


def test_another_workspace_sees_none_of_the_rows(loaded: Loaded) -> None:
    assert read(loaded, "/kpis", OTHER_ADMIN, OTHER)["data"] == []
    assert read(loaded, "/groups", OTHER_ADMIN, OTHER)["data"] == []
    assert read(loaded, "/load-days", OTHER_ADMIN, OTHER)["data"] == []


# The 5.2 seed on the live reads: KPIs, groups and days against the mocks, F4's files, the map and a load.
