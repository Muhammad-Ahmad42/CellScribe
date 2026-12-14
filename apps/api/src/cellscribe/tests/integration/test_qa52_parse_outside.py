import time
from pathlib import Path

import pytest

from cellscribe.modules.normalisation import check
from cellscribe.modules.normalisation.reading import StagedFile, read_file
from cellscribe.modules.normalisation.staging import ColumnMap
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.norm_tools import (
    csv_of,
    days_ago,
    file_outcome,
    load_file,
    new_feed,
    text_day,
)

pytestmark = pytest.mark.integration
PARSE_SECONDS = 12


def test_qa52_e4_a_slow_parse_holds_no_open_transaction(
    database: Database, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    def slow(path: Path, media_type: str, column_map: ColumnMap) -> StagedFile:
        time.sleep(PARSE_SECONDS)
        return read_file(path, media_type, column_map)

    monkeypatch.setattr(check, "read_file", slow)
    feed = new_feed(database, tmp_path)
    row = ",".join([text_day(days_ago(1)), "NR_1", "99", "98", "98", "100", "40"])
    file_id = load_file(database, feed, csv_of(row))
    with database.admin() as admin:
        assert file_outcome(admin, file_id) == ("loaded", None)


# QA for review point 4: a parse over the 10 s idle limit must not cut the load.
