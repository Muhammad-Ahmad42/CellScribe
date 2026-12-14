import argparse
import os
import sys
from collections.abc import Mapping, Sequence
from datetime import UTC, datetime
from pathlib import Path

import psycopg

from cellscribe.core.config import ENVIRONMENT_VARIABLE
from cellscribe.core.db.bootstrap import ADMIN_VARIABLES
from cellscribe.core.db.settings import HOST_VARIABLE, NAME_VARIABLE, PORT_VARIABLE
from cellscribe.core.identity.settings import ISSUER_VARIABLE
from cellscribe.seed.clock import shift_for
from cellscribe.seed.records import SEED_FILE, read_seed
from cellscribe.seed.writer import COUNTED, write_seed

ALLOWED_ENVIRONMENTS = ("development", "test")


class SeedRefusedError(Exception):
    pass


def check_environment(environ: Mapping[str, str]) -> None:
    found = environ.get(ENVIRONMENT_VARIABLE)
    if found not in ALLOWED_ENVIRONMENTS:
        raise SeedRefusedError(f"{ENVIRONMENT_VARIABLE} must be development or test, got {found!r}")


def parse(arguments: Sequence[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(prog="python -m cellscribe.seed")
    parser.add_argument("--literal", action="store_true", help="write the fixtures' times unchanged")
    parser.add_argument("--file", type=Path, default=SEED_FILE, help="the seed file to load")
    return parser.parse_args(arguments)


def run(environ: Mapping[str, str], arguments: Sequence[str] = ()) -> dict[str, int]:
    check_environment(environ)
    options = parse(arguments)
    data = read_seed(options.file)
    now = datetime.now(UTC)
    shift = shift_for(data.clock, now, options.literal)
    with psycopg.connect(
        host=environ[HOST_VARIABLE],
        port=environ[PORT_VARIABLE],
        dbname=environ[NAME_VARIABLE],
        user=environ[ADMIN_VARIABLES[0]],
        password=environ[ADMIN_VARIABLES[1]],
    ) as connection:
        counts = write_seed(connection, data, shift, environ[ISSUER_VARIABLE], now)
    return {table: counts[table] for table in COUNTED}


def main() -> None:
    try:
        added = run(os.environ, sys.argv[1:])
    except SeedRefusedError as error:
        sys.exit(str(error))
    sys.stdout.write("".join(f"{table}: {count} added\n" for table, count in added.items()))


# The command line: refuses outside development and test, connects as the database owner and loads the seed.
