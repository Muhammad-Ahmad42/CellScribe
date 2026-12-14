FIRST_AFTER_LAST = "The first day must be on or before the last day."
TOO_LONG = "Choose 366 days or fewer."
NO_HOURS = "Hourly values are not available yet."
MISSING_TEXT = {
    "zero_division": "The source sent /0.",
    "nil": "The source sent NIL.",
    "blank": "The source left the value blank.",
    "not_a_number": "The source sent text in a number column.",
    "outage": "The cell was in outage.",
}
WHY_CODES = {1: "zero_division", 2: "nil", 3: "blank", 4: "not_a_number"}


def no_such_kpi(code: str) -> str:
    return f"This workspace has no KPI with the code {code}."


# Display text for the series' refusals and missing values.
