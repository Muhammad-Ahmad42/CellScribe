from collections.abc import Mapping
from datetime import date

from cellscribe.modules.normalisation.day_marks import hhmm
from cellscribe.modules.normalisation.health import score
from cellscribe.modules.normalisation.health_repository import DayScore
from cellscribe.modules.normalisation.load_schemas import (
    DuplicateOf,
    LoadFigures,
    LoadFile,
    MissingReason,
)
from cellscribe.modules.normalisation.load_texts import MISSING_TEXT
from cellscribe.modules.normalisation.read_repository import DuplicateData, FigureCounts, FileData

STEPS = frozenset({"waiting_for_scan", "checking_file", "mapping_columns", "loading_rows", "scoring_health"})


def file_row(data: FileData) -> LoadFile:
    checking = data.state == "checking"
    return LoadFile.model_validate(
        {
            "load_id": data.load_id,
            "file_id": data.file_id,
            "file_name": data.name,
            "via": data.kind,
            "received_at": data.received_at,
            "usual_at": hhmm(data.usual_arrival),
            "expected_by": None,
            "rows_read": data.rows_read,
            "rows_rejected": data.rows_rejected,
            "slash_zero": None if checking else data.slash_zero,
            "nil": None if checking else data.nil,
            "health_score": data.health_score,
            "state": data.state,
            "step": data.step if checking and data.step in STEPS else None,
            "replaced_at": data.replaced_at if data.state == "superseded" else None,
            "replaced_by_name": data.replaced_by_name if data.state == "superseded" else None,
            "duplicate_of": None,
        }
    )


def duplicate_row(data: DuplicateData) -> LoadFile:
    return LoadFile.model_validate(
        {
            "load_id": None,
            "file_id": None,
            "file_name": data.file_name,
            "via": data.via,
            "received_at": data.received_at,
            "usual_at": None,
            "expected_by": None,
            "rows_read": None,
            "rows_rejected": None,
            "slash_zero": None,
            "nil": None,
            "health_score": None,
            "state": "duplicate",
            "step": None,
            "replaced_at": None,
            "replaced_by_name": None,
            "duplicate_of": DuplicateOf(load_id=data.load_id, loaded_at=data.loaded_at),
        }
    )


def day_score(scores: Mapping[date, DayScore]) -> int | None:
    expected = sum(each.expected for each in scores.values())
    if expected <= 0:
        return None
    return score(sum(each.usable for each in scores.values()), expected)


def missing_reason(state: str, health: int | None) -> MissingReason | None:
    if health is not None:
        return None
    if state == "checking":
        return MissingReason(code="still_checking", text=MISSING_TEXT["still_checking"])
    if state == "failed":
        return MissingReason(code="file_unreadable", text=MISSING_TEXT["file_unreadable"])
    return MissingReason(code="not_scored_yet", text=MISSING_TEXT["not_scored_yet"])


def figures(counts: FigureCounts, scores: Mapping[date, DayScore], late: int, duplicates: int) -> LoadFigures:
    cells, cell_days = max(counts.cells, 1), max(counts.cell_days, 1)
    gaps = sum(max(each.expected - each.reported, 0) for each in scores.values())
    return LoadFigures(
        slash_zero_share=counts.slash_zero / cells,
        nil_share=counts.nil / cells,
        outage_share=counts.outage / cell_days,
        missing_cell_days=gaps,
        late_files=late,
        duplicates_refused=duplicates,
    )


def no_figures() -> LoadFigures:
    return LoadFigures(
        slash_zero_share=None,
        nil_share=None,
        outage_share=None,
        missing_cell_days=None,
        late_files=None,
        duplicates_refused=None,
    )


# Turns the read rows into the contract's file rows, the day score, its missing reason and the six figures.
