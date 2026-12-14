from contextlib import closing
from pathlib import Path

from cellscribe.modules.normalisation.packs import pack_by_code
from cellscribe.modules.normalisation.reading.plan import find_plan, require_targets
from cellscribe.modules.normalisation.reading.rows import stage_rows
from cellscribe.modules.normalisation.reading.source import records
from cellscribe.modules.normalisation.reading.staged import Limits, StagedFile
from cellscribe.modules.normalisation.staging import ColumnMap


def read_file(path: Path, media_type: str, column_map: ColumnMap, limits: Limits | None = None) -> StagedFile:
    bounds = limits or Limits()
    wanted = require_targets(column_map)
    pack = pack_by_code(column_map.vendor_pack)
    delimiter, rows = records(path, media_type, bounds)
    with closing(rows):
        plan = find_plan(rows, wanted, bounds)
        return stage_rows(
            rows, plan, bounds, pack.date_formats if pack else (), decimal_comma=delimiter != ","
        )


# The public reader: checks the map's targets, finds the header row and stages the rows below it.
