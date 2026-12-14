from datetime import date

from cellscribe.modules.analysis.schemas import StepKey

NOT_SCORED_YET = "Not scored yet"
SCORE_FILE_UNREADABLE = "Not scored: a file couldn't be read"
NOT_RANKED_YET = "Not ranked yet"
STOPPED_BEFORE_RANKING = "Stopped before ranking"
NOT_ALLOWED_TO_START = "Your role can't start an analysis."
NOT_ALLOWED_TO_STOP = "Your role can't stop an analysis."
NOT_ALLOWED_TO_RETRY = "Your role can't retry an analysis."
STOPPED_TEXT = "The analysis stopped."
RANGE_TOO_LONG = "Choose 31 days or fewer."
RANGE_BACKWARDS = "Choose a last day on or after the first day."
EXCLUDED_NOT_VALID = "List each cell left out once, as a number above 0, up to 5,000 cells."
KPIS_NOT_DISTINCT = "List each KPI once."
NAMES_NOT_DISTINCT = "List each cell once."
GROUP_UNKNOWN = "That group isn't in this workspace."
SHOWN_NAMES = 10

STEP_LABELS: dict[StepKey, str] = {
    "read_files": "Read the files",
    "check_data_health": "Check data health",
    "compare_baselines": "Compare with baselines",
    "match_signatures": "Match fault signatures",
    "rank_impact": "Rank by impact",
    "find_causes": "Find likely causes",
    "write_notes": "Write the notes",
    "check_numbers": "Check the numbers",
}


def unknown_cells_text(names: tuple[str, ...]) -> str:
    shown = ", ".join(names[:SHOWN_NAMES])
    more = len(names) - SHOWN_NAMES
    tail = f" and {more} more" if more > 0 else ""
    return f"These cells aren't in this workspace: {shown}{tail}"


def no_load_text(day: date) -> str:
    return f"No files are loaded for {day.day} {day:%b %Y}. Choose another day or upload files."


def run_failure_text(key: StepKey | None, reason: str | None) -> str:
    if key is None:
        return STOPPED_TEXT
    label = STEP_LABELS[key]
    return f"{label} failed. {reason}" if reason else f"{label} failed."


# Display text of the runs API: missing reasons, step labels, refusals and withheld actions.
