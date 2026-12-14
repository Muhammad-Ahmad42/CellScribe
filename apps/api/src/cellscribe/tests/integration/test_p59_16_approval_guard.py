from collections.abc import Iterator
from uuid import UUID

import psycopg
import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.approval_tools import Desk, new_desk
from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database, version

pytestmark = pytest.mark.integration

PRIOR = "p59_15"
HEAD = "p59_16"
TRIGGER = "SELECT count(*) FROM pg_trigger WHERE tgname = 'approval_guard' AND NOT tgisinternal"
STATUS = "SELECT status FROM workflow.approval WHERE id = %s"
CLOSE = (
    "UPDATE workflow.approval SET status = 'decided', decision = 'approved', decided_by = %s, "
    "decided_at = now() WHERE id = %s"
)


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database, "cellscribe_p5916_scratch") as name:
        yield name


@pytest.fixture(scope="module")
def desk(database: Database) -> Desk:
    return new_desk(database)


def pending(database: Database, desk: Desk, skip: int = 0) -> UUID:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT id FROM workflow.approval WHERE workspace_id = %s AND status = 'pending' ORDER BY id",
            (desk.scene.workspace,),
        ).fetchall()
    return UUID(str(rows[skip][0]))


def refused(database: Database, statement: str, params: tuple[object, ...]) -> None:
    with database.admin() as admin, pytest.raises(psycopg.Error) as caught:
        admin.execute(statement, params)
    assert caught.value.sqlstate == "CS409"


def test_pending_hash_and_reminders_may_change_but_not_identity(database: Database, desk: Desk) -> None:
    target = pending(database, desk)
    with database.admin() as admin:
        admin.execute(
            "UPDATE workflow.approval SET content_hash = 'sha256:new', remind_at = now(), "
            "reminded_at = now() WHERE id = %s",
            (target,),
        )
    refused(database, "UPDATE workflow.approval SET subject_id = %s WHERE id = %s", (uuid7(), target))
    refused(
        database,
        "UPDATE workflow.approval SET requested_at = now() - interval '1 day' WHERE id = %s",
        (target,),
    )


def test_pending_may_be_decided_or_expired_but_the_hash_cannot_move_with_it(
    database: Database, desk: Desk
) -> None:
    first, second = pending(database, desk, 0), pending(database, desk, 1)
    refused(
        database,
        "UPDATE workflow.approval SET status = 'decided', decision = 'approved', decided_by = %s, "
        "decided_at = now(), content_hash = 'sha256:other' WHERE id = %s",
        (desk.manager_id, first),
    )
    with database.admin() as admin:
        admin.execute(CLOSE, (desk.manager_id, first))
        admin.execute(
            "UPDATE workflow.approval SET status = 'expired', decided_at = now() WHERE id = %s", (second,)
        )
        assert admin.execute(STATUS, (first,)).fetchone() == ("decided",)
        assert admin.execute(STATUS, (second,)).fetchone() == ("expired",)


def test_nothing_changes_once_a_row_has_left_pending(database: Database, desk: Desk) -> None:
    target = pending(database, desk)
    with database.admin() as admin:
        admin.execute(CLOSE, (desk.manager_id, target))
    refused(
        database,
        "UPDATE workflow.approval SET status = 'pending', decision = NULL, decided_by = NULL, "
        "decided_at = NULL WHERE id = %s",
        (target,),
    )
    refused(database, "UPDATE workflow.approval SET decision = 'rejected' WHERE id = %s", (target,))
    refused(database, "UPDATE workflow.approval SET decided_by = %s WHERE id = %s", (uuid7(), target))
    refused(database, "UPDATE workflow.approval SET content_hash = 'sha256:x' WHERE id = %s", (target,))
    refused(database, "UPDATE workflow.approval SET reminded_at = now() WHERE id = %s", (target,))


def test_guard_goes_down_and_up_again(database: Database, scratch: str) -> None:
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == HEAD
        assert admin.execute(TRIGGER).fetchone() == (1,)
    rollback(database, PRIOR, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == PRIOR
        assert admin.execute(TRIGGER).fetchone() == (0,)
        assert admin.execute("SELECT to_regprocedure('workflow.guard_approval()')").fetchone() == (None,)
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert admin.execute(TRIGGER).fetchone() == (1,)


# The approval guard trigger: each refused change, each allowed one, and the migration down and up again.
