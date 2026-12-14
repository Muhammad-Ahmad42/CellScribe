from cellscribe.core.problems import ProblemType
from cellscribe.modules.analysis.engine.constants import HIGH_AT, MEDIUM_AT

RUN_NOT_CANCELLABLE = ProblemType("/problems/run-not-cancellable", "This run cannot be stopped", 409)
RUN_NOT_RETRYABLE = ProblemType("/problems/run-not-retryable", "This run cannot be retried", 409)
RUN_READ_ONLY = ProblemType("/problems/run-read-only", "This run has been replaced", 409)

FAMILY_NAMES = {
    "capacity": "Capacity",
    "interference": "Interference",
    "coverage": "Coverage",
    "mobility": "Mobility",
    "accessibility": "Accessibility",
    "retainability": "Retainability",
    "transport": "Transport",
    "power": "Power",
}
SEVERITY_REASONS = {
    "extreme_deviation": "Far outside the cell's normal range.",
    "large_deviation": "Well outside the cell's normal range.",
    "moderate_deviation": "Outside the cell's normal range.",
    "alarm_only": "Past the alarm level; too few days to compare with a normal.",
    "long_episode": "Has lasted three days or more.",
    "top_ranked": "Among the most serious issues of the day.",
}
MISSING_COUNTERS = "No counters in the source"
NOT_COUNTED = "Not counted for this KPI"
NO_USERS = "No users count in the source"
NO_BASELINE = "Too few days to learn a normal."


def family_name(code: str) -> str:
    return FAMILY_NAMES.get(code, code.replace("_", " ").capitalize())


def severity_reason_text(code: str) -> str:
    return SEVERITY_REASONS.get(code, SEVERITY_REASONS["moderate_deviation"])


def confidence_word(percent: int) -> str:
    if percent >= HIGH_AT:
        return "High"
    return "Medium" if percent >= MEDIUM_AT else "Low"


def baseline_days_warning(count: int) -> str:
    noun = "cell has" if count == 1 else "cells have"
    return f"{count} {noun} too few days to learn a normal."


def group_name(family: str, sites: int) -> str:
    noun = "site" if sites == 1 else "sites"
    return f"{family_name(family)} drop · {sites} {noun}"


def episode_name(kpi_name: str, started_on: str) -> str:
    return f"{kpi_name} · since {started_on}"


def file_unreadable_text(file_name: str | None) -> str:
    name = file_name or "the file"
    return f"CellScribe could not read {name}. Fix the file or its mapping, then load it again."


def attempts_exhausted_text(attempts: int) -> str:
    return f"This step stopped after {attempts} attempts."


# Display text of the analysis module: problem types, families, severity reasons, warnings and failures.
