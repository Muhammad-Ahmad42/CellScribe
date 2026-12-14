import asyncio
import logging
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import UUID, uuid4

import psycopg
import pytest

from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE, verify_chain, write_digest
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.digests import digest_key
from cellscribe.core.jobs.repository import ClaimedJob
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.tests.integration.audit_tools import write_events
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.job_tools import new_workspace

pytestmark = pytest.mark.integration

MOVE_HEAD = (
    "UPDATE audit.chain_head h SET seq = e.seq, hash = e.hash, at = e.at FROM audit.event e "
    "WHERE h.kind = 'event' AND h.scope = '{ws}' AND e.workspace_id = '{ws}' AND e.seq = 6"
)
MOVE_POSITION = (
    "UPDATE audit.verified_position p SET seq = e.seq, hash = e.hash FROM audit.event e "
    "WHERE p.kind = 'event' AND p.scope = '{ws}' AND e.workspace_id = '{ws}' AND e.seq = 6"
)
OWNER_CUT = [
    "SET ROLE cs_owner",
    "GRANT DELETE ON audit.event TO cs_definer",
    "ALTER TABLE audit.event DISABLE TRIGGER USER",
    "SET ROLE cs_definer",
    "DELETE FROM audit.event WHERE workspace_id = '{ws}' AND seq > 6",
    MOVE_HEAD,
    MOVE_POSITION,
    "RESET ROLE",
    "SET ROLE cs_owner",
    "ALTER TABLE audit.event ENABLE TRIGGER USER",
    "REVOKE DELETE ON audit.event FROM cs_definer",
]


def _job(database: Database, root: Path, kind: str, payload: dict[str, object]) -> None:
    async def scenario() -> None:
        job = ClaimedJob(0, kind, payload, None, uuid4())
        handler = verify_chain if kind == "audit_verify" else write_digest
        async with sessions(database, "cs_scheduler") as pool:
            await handler(JobContext(job, "test", pool, {STORAGE_SERVICE: LocalStorage(root)}))

    asyncio.run(scenario())


def _verify(database: Database, root: Path, workspace: UUID) -> None:
    _job(database, root, "audit_verify", {"chain": "event", "scope": str(workspace)})


def _owner_cut(database: Database, workspace: UUID) -> None:
    url = database.url("cs_migrator")
    with psycopg.connect(
        host=url.host, port=url.port, user=url.username, password=url.password, dbname=url.database
    ) as connection:
        connection.autocommit = True
        for statement in OWNER_CUT:
            connection.execute(statement.format(ws=workspace))


def _last(database: Database, workspace: UUID) -> tuple[object, ...] | None:
    with database.admin() as admin:
        return admin.execute(
            "SELECT action, detail ->> 'reason' FROM audit.event WHERE workspace_id = %s "
            "ORDER BY seq DESC LIMIT 1",
            (workspace,),
        ).fetchone()


def _anchored_then_cut(database: Database, root: Path) -> UUID:
    workspace = new_workspace(database)
    write_events(database, workspace, 12)
    _verify(database, root, workspace)
    _job(database, root, "audit_digest", {})
    write_events(database, workspace, 4)
    _owner_cut(database, workspace)
    return workspace


def _errors(caplog: pytest.LogCaptureFixture, text: str) -> list[str]:
    found = [r.getMessage() for r in caplog.records if r.levelno == logging.ERROR]
    return [message for message in found if text in message]


def test_an_owner_cut_that_moves_head_and_position_is_caught_by_the_digest(
    database: Database, tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    workspace = _anchored_then_cut(database, tmp_path)
    caplog.set_level(logging.INFO, logger="cellscribe")
    _verify(database, tmp_path, workspace)
    assert _last(database, workspace) == ("audit.verify_failed", "behind")
    assert _errors(caplog, "behind")


def test_a_cut_refilled_past_the_digest_is_caught_as_rewritten(database: Database, tmp_path: Path) -> None:
    workspace = _anchored_then_cut(database, tmp_path)
    write_events(database, workspace, 10)
    _verify(database, tmp_path, workspace)
    assert _last(database, workspace) == ("audit.verify_failed", "rewritten")


def test_a_clean_chain_still_passes_against_the_digest(database: Database, tmp_path: Path) -> None:
    workspace = new_workspace(database)
    write_events(database, workspace, 5)
    _job(database, tmp_path, "audit_digest", {})
    write_events(database, workspace, 3)
    _verify(database, tmp_path, workspace)
    assert _last(database, workspace) == ("audit.verified", None)


def test_a_damaged_digest_is_logged_and_the_chain_is_checked_without_it(
    database: Database, tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    workspace = new_workspace(database)
    write_events(database, workspace, 2)
    asyncio.run(LocalStorage(tmp_path).put(digest_key(datetime.now(UTC).date()), b'{"digest": {}}'))
    caplog.set_level(logging.INFO, logger="cellscribe")
    _verify(database, tmp_path, workspace)
    assert _last(database, workspace) == ("audit.verified", None)
    assert _errors(caplog, "damaged")


def test_a_missing_previous_digest_is_an_error_but_the_first_digest_is_not(
    database: Database, tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.INFO, logger="cellscribe")
    first, later = tmp_path / "first", tmp_path / "later"
    _job(database, first, "audit_digest", {})
    assert not _errors(caplog, "missing")
    older = datetime.now(UTC).date() - timedelta(days=3)
    asyncio.run(LocalStorage(later).put(digest_key(older), b"{}"))
    _job(database, later, "audit_digest", {})
    assert _errors(caplog, "missing")


# M1 (B104): the nightly check reads the last digest back, so a cut that moves the anchor is still caught.
