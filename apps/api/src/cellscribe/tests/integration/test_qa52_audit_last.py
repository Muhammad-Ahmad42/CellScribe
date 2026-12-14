from collections.abc import Iterator
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.norm_tools import csv_of, days_ago, load_file, new_feed, text_day
from cellscribe.tests.integration.qa52_trace import traced
from cellscribe.tests.integration.settings_tools import (
    add_map,
    base,
    csv_body,
    good_rows,
    park_jobs,
    put_file,
    run_jobs,
    seed_catalogue,
    settings_app,
)
from cellscribe.tests.integration.sources_tools import KEY, Space, new_space

pytestmark = pytest.mark.integration
HEADER = (
    "Date,Cell Name,Cell Availability (%),RRC Setup Success Rate (%),RRC Setup Successes,RRC Setup Attempts"
)
SITES = "Site,Cell,Latitude,Longitude,Band,Sector,Azimuth,Groups\nS1,NR-1,51.5,-0.1,n78,1,90,region:North\n"


@pytest.fixture(autouse=True)
def parked(database: Database) -> Iterator[None]:
    yield
    park_jobs(database)


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("qa52")


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(settings_app(database, root), raise_server_exceptions=False) as found:
        yield found


def ready(database: Database, root: Path) -> Space:
    space = new_space(database)
    with database.admin() as admin:
        seed_catalogue(admin, space.workspace)
        add_map(admin, space, space.mailbox_source)
        put_file(admin, root, space, space.mailbox_source, csv_body(*good_rows()))
    return space


def test_qa52_e4_a_loaded_and_a_failed_load_write_their_audit_event_last(
    database: Database, tmp_path: Path
) -> None:
    feed = new_feed(database, tmp_path)
    good = ",".join([text_day(days_ago(1)), "NR_1", "99", "98", "98", "100"])
    bad = "not a date,NR_1,1,1,1,1"
    with traced() as trace:
        load_file(database, feed, csv_of(good, header=HEADER))
        load_file(database, feed, csv_of(bad, header=HEADER))
    assert trace.audits() == 2
    assert trace.late() == []


def test_qa52_e4_loading_again_writes_its_audit_event_last(database: Database, tmp_path: Path) -> None:
    space = new_space(database)
    feed = new_feed(database, tmp_path, space.workspace)
    file_id = load_file(database, feed, csv_of("not a date,NR_1,1,1,1,1", header=HEADER))
    headers = {**space.admin, "Idempotency-Key": str(uuid4())}
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found, traced() as trace:
        answer = found.post(f"/v1/workspaces/{space.workspace}/files/{file_id}/loads", headers=headers)
    assert answer.status_code == 202
    assert trace.audits() == 1
    assert trace.late() == []


def test_qa52_j6_a_limit_and_a_formula_change_write_their_audit_event_last(
    client: TestClient, database: Database, root: Path
) -> None:
    space = ready(database, root)
    with traced() as trace:
        for slot, body, version in ((2, {"target": 99.5}, '"1"'), (1, {"agg": "mean"}, '"1"')):
            headers = {**space.admin, "Idempotency-Key": str(uuid4()), "If-Match": version}
            answer = client.patch(f"{base(space)}/kpis/{slot}", json=body, headers=headers)
            assert answer.status_code == 200, answer.text
    assert trace.audits() == 2
    assert trace.late() == []


def test_qa52_j8_a_saved_map_a_source_test_and_a_site_list_write_their_audit_event_last(
    client: TestClient, database: Database, root: Path
) -> None:
    space = ready(database, root)
    columns = [
        {"header": "Date", "target": {"kind": "date", "slot": None}},
        {"header": "Cell Name", "target": {"kind": "cell", "slot": None}},
        {"header": "Extra", "target": {"kind": "ignored", "slot": None}},
    ]
    with traced() as trace:
        saved = {**space.admin, "Idempotency-Key": str(uuid4()), "If-Match": '"1"'}
        url = f"{base(space)}/sources/{space.mailbox_source}/column-map"
        assert client.patch(url, json={"columns": columns}, headers=saved).status_code == 200
        headers = {**space.admin, "Idempotency-Key": str(uuid4())}
        started = client.post(f"{base(space)}/sources/{space.mailbox_source}/test", headers=headers)
        assert started.status_code == 202, started.text
        run_jobs(database, root, space.workspace)
        files = {"file": ("sites.csv", SITES.encode(), "text/csv")}
        sent = {**space.admin, "Idempotency-Key": str(uuid4())}
        assert client.post(f"{base(space)}/topology-imports", headers=sent, files=files).status_code == 202
        run_jobs(database, root, space.workspace)
    assert trace.audits() == 3
    assert trace.late() == []


# QA for B105: the audit event is the last write of every 5.2 transaction that appends one.
