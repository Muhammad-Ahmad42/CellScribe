import asyncio
import time
from collections.abc import Coroutine
from dataclasses import dataclass
from datetime import date
from typing import Any
from uuid import UUID

import psycopg
import pytest
from sqlalchemy import TextClause, text
from sqlalchemy.exc import DBAPIError

from cellscribe.core.ids import uuid7
from cellscribe.core.tenancy import open_transaction
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.audit_tools import INSERT_EVENT, actions
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database, sessions, sqlstate
from cellscribe.tests.integration.samples import tenant_tables

pytestmark = pytest.mark.integration

DEACTIVATE = text("SELECT core.set_deactivation(:o, :u, false)")
CHANGE = text("SELECT core.change_membership(:w, :u, 'viewer')")
EVENT = {"actor": "system", "action": "load.finished", "target": "load:1", "detail": "{}"}


@dataclass(frozen=True)
class Org:
    id: UUID
    busy: UUID
    quiet: UUID
    owner: UUID
    leaver: UUID
    engineer: UUID


def _org(database: Database) -> Org:
    with database.admin() as admin:
        org = seed.organisation(admin)
        busy, quiet = seed.workspace(admin, org), seed.workspace(admin, org)
        owner, leaver, engineer = seed.user(admin), seed.user(admin), seed.user(admin)
        seed.org_admin(admin, org, owner)
        seed.member(admin, quiet, leaver)
        seed.member(admin, busy, engineer)
    return Org(org, busy, quiet, owner, leaver, engineer)


async def _as_owner(database: Database, org: Org, statement: TextClause, params: dict[str, object]) -> object:
    async with sessions(database) as pool, open_transaction(pool, workspace_id=None, user_id=org.owner) as s:
        await s.execute(text("SET LOCAL lock_timeout = '3s'"))
        return await s.scalar(statement, params)


def _strong_then_no_key(database: Database, workspace: UUID) -> tuple[str | None, int]:
    refused: str | None = None
    with database.admin() as admin:
        admin.execute("SET lock_timeout = '500ms'")
        try:
            with admin.transaction():
                admin.execute("SELECT 1 FROM core.workspace WHERE id = %s FOR UPDATE", (workspace,))
        except psycopg.errors.LockNotAvailable as error:
            refused = error.sqlstate
        with admin.transaction():
            found = admin.execute(
                "SELECT 1 FROM core.workspace WHERE id = %s FOR NO KEY UPDATE", (workspace,)
            ).fetchall()
    return refused, len(found)


async def _hold_then[T](database: Database, org: Org, work: Coroutine[Any, Any, T]) -> tuple[T, str | None]:
    ended: str | None = None
    async with sessions(database) as pool:
        holder = open_transaction(pool, workspace_id=org.busy, user_id=None)
        session = await holder.__aenter__()
        await session.execute(text(INSERT_EVENT), {"w": org.busy, **EVENT})
        result = await work
        try:
            await holder.__aexit__(None, None, None)
        except DBAPIError as error:
            ended = sqlstate(error) or "ended"
    return result, ended


def test_offboarding_is_not_blocked_by_an_open_audited_transaction(database: Database) -> None:
    org = _org(database)
    offboard = _as_owner(database, org, DEACTIVATE, {"o": org.id, "u": org.leaver})
    assert asyncio.run(_hold_then(database, org, offboard)) == (True, None)
    with database.admin() as admin:
        assert actions(admin, org.quiet) == ["membership.ended"]


def test_a_strong_row_lock_would_wait_on_the_audit_key_lock(database: Database) -> None:
    org = _org(database)
    probe = asyncio.to_thread(_strong_then_no_key, database, org.busy)
    found, ended = asyncio.run(_hold_then(database, org, probe))
    assert (found, ended) == (("55P03", 1), None)


def test_the_idle_timeout_ends_a_transaction_holding_the_chain(database: Database) -> None:
    org = _org(database)

    async def change() -> tuple[object, float]:
        started = time.monotonic()
        async with (
            sessions(database) as pool,
            open_transaction(pool, workspace_id=None, user_id=org.owner) as s,
        ):
            found = await s.scalar(CHANGE, {"w": org.busy, "u": org.engineer})
        return found, time.monotonic() - started

    (changed, waited), ended = asyncio.run(_hold_then(database, org, change()))
    assert changed is True
    assert 5 < waited < 20
    assert ended is not None
    with database.admin() as admin:
        assert actions(admin, org.busy) == ["membership.changed"]


def test_every_login_carries_both_timeouts(database: Database) -> None:
    assert scalar(database, "SHOW idle_in_transaction_session_timeout") == "10s"
    assert scalar(database, "SHOW transaction_timeout") == "2min"
    assert scalar(database, "SHOW transaction_timeout", who=As(login="cs_operator")) == "15min"


def test_marking_an_unknown_person_as_support_is_not_found(database: Database) -> None:
    mark = "SELECT core.set_support_user(:u, :s)"
    for value in (True, False):
        found = scalar(database, mark, {"u": uuid7(), "s": value}, As(login="cs_operator"))
        assert refusal(found) == "CS404"


def test_a_zone_change_is_kept_per_workspace_and_audited(database: Database) -> None:
    org = _org(database)
    with database.admin() as admin:
        assert "core.workspace_zone" in tenant_tables(admin)
    insert = "SELECT core.set_workspace_zone(:w, 'Asia/Riyadh', 1)"
    params = {"w": org.busy}
    assert run(database, insert, params, As(workspace=org.busy, user=org.owner)) is not None
    insertion = (
        "INSERT INTO core.workspace_zone (workspace_id, time_zone, effective_on, set_by) "
        "VALUES (:w, 'Asia/Riyadh', :d, :u)"
    )
    direct = {"w": org.busy, "d": date(2026, 12, 11), "u": org.owner}
    assert refusal(run(database, insertion, direct, As(workspace=org.busy, user=org.owner))) == "42501"
    elsewhere = As(workspace=org.quiet, user=org.owner)
    count = "SELECT count(*) FROM core.workspace_zone WHERE workspace_id = :w"
    assert scalar(database, count, params, elsewhere) == 0
    removal = "DELETE FROM core.workspace_zone WHERE workspace_id = :w"
    assert refusal(run(database, removal, {"w": org.busy}, As(workspace=org.busy))) == "42501"
    with database.admin() as admin:
        assert "core.workspace_zone.insert" in actions(admin, org.busy)


# Batch 4.3 database rules: no-key locks and timeouts (B105), unknown support users (B107), workspace zones.
