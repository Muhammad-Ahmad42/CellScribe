import os

os.environ["TESTCONTAINERS_RYUK_DISABLED"] = "true"

from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import Database, bootstrap, migrate, running_postgres


@pytest.fixture(scope="session")
def database() -> Iterator[Database]:
    with running_postgres() as started:
        bootstrap(started)
        migrate(started)
        yield started


# Integration fixtures: Ryuk is off, so each run starts and removes its own throwaway PostgreSQL.
