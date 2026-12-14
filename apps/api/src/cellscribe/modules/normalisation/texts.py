from cellscribe.modules.normalisation.staging import RejectCode, TestReason

REASON_TEXT: dict[TestReason, str] = {
    "no_cell_column": "No column is mapped to the cell name.",
    "no_date_column": "No column is mapped to the date.",
    "no_kpi_column": "No column is mapped to a KPI.",
    "file_unreadable": "The file couldn't be opened.",
}
REJECT_TEXT: dict[RejectCode, str] = {
    "unknown_cell": "The cell name is missing",
    "bad_date": "The date can't be read",
    "outside_period": "The date is in the future or too old to keep",
    "repeated_row": "The same cell and day appear twice",
}
TOPOLOGY_TEXT: dict[str, str] = {
    "missing_site": "The site code is missing",
    "missing_coordinates": "Latitude or longitude is missing",
    "bad_coordinates": "Latitude or longitude isn't a valid position",
    "repeated_cell": "The cell appears twice in the file",
    "bad_azimuth": "The azimuth must be a whole number from 0 to 359",
    "missing_cell_name": "The cell name is missing",
    "unknown_band": "The band's technology isn't known",
}
TOPOLOGY_FAILURE: dict[str, str] = {
    "columns_missing": "The file needs the columns Site, Cell, Latitude, Longitude and Band.",
    "file_unreadable": "The file couldn't be opened.",
    "malware_found": "The file didn't pass the security scan and was deleted.",
    "attempts_exhausted": "Couldn't finish checking this file.",
}
NO_FILE = "No file yet"
NEW_CELL = "new_cell"
NEW_CELL_TEXT = "The cell is new and its technology isn't known"


def reason_text(code: TestReason) -> str:
    return REASON_TEXT[code]


def reject_text(code: str, detail: str | None) -> str:
    if code == "unknown_cell" and detail == NEW_CELL:
        return NEW_CELL_TEXT
    return {str(key): value for key, value in REJECT_TEXT.items()}.get(code, REJECT_TEXT["unknown_cell"])


def topology_text(code: str) -> str:
    return TOPOLOGY_TEXT.get(code, "The row can't be used")


def failure_reason(code: str | None) -> str | None:
    if code is None:
        return None
    return TOPOLOGY_FAILURE.get(code, TOPOLOGY_FAILURE["attempts_exhausted"])


# J8's and J7's texts: test failure reasons, reject reasons and the site list's refusals.
