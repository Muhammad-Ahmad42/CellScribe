import os

os.environ["TESTCONTAINERS_RYUK_DISABLED"] = "true"

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.seed.command import run
from cellscribe.tests.integration.harness import Database, bootstrap, migrate, running_postgres
from cellscribe.tests.integration.seed_tools import Loaded, environment, seeded_app, seeded_database
from cellscribe.tests.tokens import rsa_key

SEED_KEY = rsa_key("seed-1")


@pytest.fixture(scope="session")
def database() -> Iterator[Database]:
    with running_postgres() as started:
        bootstrap(started)
        migrate(started)
        yield started


@pytest.fixture(scope="module")
def loaded(database: Database) -> Iterator[Loaded]:
    with seeded_database(database) as name:
        added = run(environment(database, name))
        with TestClient(seeded_app(database, name, SEED_KEY), raise_server_exceptions=False) as client:
            yield Loaded(database, name, client, added, SEED_KEY)


# Integration fixtures: Ryuk is off, so each run starts and removes its own throwaway PostgreSQL.
