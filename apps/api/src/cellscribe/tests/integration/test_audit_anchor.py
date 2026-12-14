import asyncio
import hashlib
import json
import logging
from datetime import UTC, datetime
from pathlib import Path
from uuid import UUID, uuid4

import pytest

from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE, verify_chain, write_digest
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.digests import canonical, digest_key
from cellscribe.core.jobs.repository import ClaimedJob
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, run
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.job_tools import SCHEDULER, new_workspace

pytestmark = pytest.mark.integration

VERIFY = "SELECT reason, broken_at FROM audit.verify_and_anchor(:k, :s, NULL, NULL)"
POSITION = "SELECT seq FROM audit.verified_position WHERE kind = %s AND scope = %s"
TAMPER = [
    "ALTER TABLE audit.event DISABLE TRIGGER event_no_change",
    "UPDATE audit.event SET detail = '{\"changed\": true}' WHERE workspace_id = %s AND seq = 2",
    "ALTER TABLE audit.event ENABLE TRIGGER event_no_change",
]
CUT = [
    "ALTER TABLE audit.event DISABLE TRIGGER event_no_change",
    "DELETE FROM audit.event WHERE workspace_id = %s AND seq > 1",
    "ALTER TABLE audit.event ENABLE TRIGGER event_no_change",
    "UPDATE audit.chain_head h SET seq = 1, hash = e.hash FROM audit.event e "
    "WHERE h.kind = 'event' AND h.scope = %s::text AND e.workspace_id = %s AND e.seq = 1",
]


def _events(database: Database, workspace: UUID, count: int) -> None:
    with database.admin() as admin:
        for number in range(count):
            admin.execute("SELECT audit.append_event(%s, 'test.event', %s, '{}')", (workspace, f"t:{number}"))


def _run(database: Database, statements: list[str], workspace: UUID) -> None:
    with database.admin() as admin:
        for statement in statements:
            values = tuple([workspace] * statement.count("%s"))
            admin.execute(statement, values)


def _verify(database: Database, kind: str, scope: str) -> object:
    return run(database, VERIFY, {"k": kind, "s": scope}, SCHEDULER)


def _last_action(database: Database, workspace: UUID) -> object:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT action, detail ->> 'reason' FROM audit.event WHERE workspace_id = %s "
            "ORDER BY seq DESC LIMIT 1",
            (workspace,),
        ).fetchone()
    return row


def test_a_sound_chain_is_verified_anchored_and_audited(database: Database) -> None:
    workspace = new_workspace(database)
    _events(database, workspace, 3)
    assert _verify(database, "event", str(workspace)) == [(None, None)]
    with database.admin() as admin:
        assert admin.execute(POSITION, ("event", str(workspace))).fetchone() == (3,)
        organisation = seed.organisation(admin)
        admin.execute(
            "SELECT audit.append_org_event(%s, 'test.event', 'o', '{}', NULL, NULL)", (organisation,)
        )
    assert _last_action(database, workspace) == ("audit.verified", None)
    assert _verify(database, "org_event", str(organisation)) == [(None, None)]
    assert _verify(database, "platform_event", "platform") == [(None, None)]


def test_only_the_scheduler_checks_and_only_known_chains(database: Database) -> None:
    workspace = new_workspace(database)
    assert (
        refusal(run(database, VERIFY, {"k": "event", "s": str(workspace)}, As(workspace=workspace)))
        == "42501"
    )
    assert refusal(_verify(database, "event", str(uuid4()))) == "CS404"
    assert refusal(_verify(database, "event", "../platform")) == "CS404"
    assert refusal(_verify(database, "platform_event", str(workspace))) == "CS404"


def _check(database: Database, workspace: UUID, root: Path) -> None:
    async def scenario() -> None:
        job = ClaimedJob(0, "audit_verify", {"chain": "event", "scope": str(workspace)}, None, uuid4())
        services = {STORAGE_SERVICE: LocalStorage(root)}
        async with sessions(database, "cs_scheduler") as pool:
            await verify_chain(JobContext(job, "test", pool, services))

    asyncio.run(scenario())


def test_a_broken_link_is_recorded_and_logged_as_an_error(
    database: Database, caplog: pytest.LogCaptureFixture, tmp_path: Path
) -> None:
    workspace = new_workspace(database)
    _events(database, workspace, 3)
    _run(database, TAMPER, workspace)
    caplog.set_level(logging.INFO, logger="cellscribe")
    _check(database, workspace, tmp_path)
    assert _last_action(database, workspace) == ("audit.verify_failed", "hash")
    assert any(record.levelno == logging.ERROR and "hash" in record.getMessage() for record in caplog.records)
    with database.admin() as admin:
        assert admin.execute(POSITION, ("event", str(workspace))).fetchone() is None


def test_a_cut_tail_behind_the_verified_position_is_recorded_and_logged(
    database: Database, caplog: pytest.LogCaptureFixture, tmp_path: Path
) -> None:
    workspace = new_workspace(database)
    _events(database, workspace, 3)
    assert _verify(database, "event", str(workspace)) == [(None, None)]
    _run(database, CUT, workspace)
    caplog.set_level(logging.INFO, logger="cellscribe")
    _check(database, workspace, tmp_path)
    assert _last_action(database, workspace) == ("audit.verify_failed", "behind")
    assert any(
        record.levelno == logging.ERROR and "behind" in record.getMessage() for record in caplog.records
    )
    with database.admin() as admin:
        assert admin.execute(POSITION, ("event", str(workspace))).fetchone() == (3,)


def test_the_daily_digest_holds_every_head_and_is_written_once(database: Database, tmp_path: Path) -> None:
    storage = LocalStorage(tmp_path)

    async def scenario() -> None:
        job = ClaimedJob(0, "audit_digest", {}, None, uuid4())
        async with sessions(database, "cs_scheduler") as pool:
            await write_digest(JobContext(job, "test", pool, {STORAGE_SERVICE: storage}))

    workspace = new_workspace(database)
    _events(database, workspace, 1)
    asyncio.run(scenario())
    key = digest_key(datetime.now(UTC).date())
    written = storage.path_for(key).read_bytes()
    document = json.loads(written)
    assert document["sha256"] == hashlib.sha256(canonical(document["digest"])).hexdigest()
    assert {"kind": "event", "scope": str(workspace)}.items() <= next(
        chain for chain in document["digest"]["chains"] if chain["scope"] == str(workspace)
    ).items()
    asyncio.run(scenario())
    assert storage.path_for(key).read_bytes() == written


# B104: the nightly check anchors each chain, records a break or a cut tail, logs it, and writes the digest.
