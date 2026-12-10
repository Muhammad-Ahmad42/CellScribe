from datetime import UTC, datetime

import psycopg
import pytest

from cellscribe.tests.integration.calls import As, refusal, scalar
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

SCHEDULER = As(login="cs_scheduler")
OLD = "kpi.cell_day_2015_01"
PARTITIONS = """
SELECT c.oid::regclass::text FROM pg_inherits i
  JOIN pg_class c ON c.oid = i.inhrelid
 WHERE i.inhparent = %s::regclass ORDER BY 1
"""


def _partitions(database: Database, parent: str) -> list[str]:
    with database.admin() as admin:
        return [str(row[0]) for row in admin.execute(PARTITIONS, (parent,)).fetchall()]


def _as_owner(database: Database, statement: str) -> None:
    url = database.url("cs_migrator")
    with psycopg.connect(
        host=url.host, port=url.port, user=url.username, password=url.password, dbname=url.database
    ) as connection:
        connection.autocommit = True
        connection.execute("SET ROLE cs_owner")
        connection.execute(statement)


def test_the_migrations_made_this_month_and_the_next_two(database: Database) -> None:
    month = datetime.now(UTC).strftime("%Y_%m")
    for parent in ("core.event_outbox", "kpi.cell_day"):
        found = _partitions(database, parent)
        assert f"{parent}_{month}" in found
        assert len(found) >= 3
    assert len(_partitions(database, "kpi.cell_day")) == 6


def test_only_the_scheduler_makes_partitions_and_a_repeat_makes_none(database: Database) -> None:
    assert refusal(scalar(database, "SELECT core.create_partitions()")) == "42501"
    assert refusal(scalar(database, "SELECT core.drop_expired_partitions()")) == "42501"
    assert scalar(database, "SELECT core.create_partitions()", who=SCHEDULER) == 0


def test_a_partition_past_its_retention_is_dropped_and_current_ones_stay(database: Database) -> None:
    _as_owner(
        database,
        f"CREATE TABLE {OLD} PARTITION OF kpi.cell_day "
        "FOR VALUES FROM ('2015-01-01 00:00+00') TO ('2015-02-01 00:00+00')",
    )
    before = _partitions(database, "kpi.cell_day")
    assert OLD in before
    assert scalar(database, "SELECT core.drop_expired_partitions()", who=SCHEDULER) == 1
    assert _partitions(database, "kpi.cell_day") == [name for name in before if name != OLD]


# Partition upkeep: first partitions from the migrations, scheduler-only functions, retention drops.
