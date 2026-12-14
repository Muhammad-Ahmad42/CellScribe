from cellscribe.modules.intake.schemas import FailureCode

FAILURE_TEXT: dict[FailureCode, str] = {
    "format_not_recognised": "CellScribe doesn't recognise this file's columns.",
    "rows_rejected": "The file couldn't be read: {rows} rows were rejected.",
    "attempts_exhausted": "Couldn't finish checking this file. Reference {trace}.",
    "malware_found": "This file didn't pass the security scan and was deleted. Reference {trace}.",
    "type_not_allowed": "CellScribe can't read this file as a CSV or XLSX file.",
    "archive_limits": "This archive holds too many files, is nested too deep or unpacks too large.",
}


def failure_text(code: FailureCode, rows: int | None, trace: str | None) -> str:
    return FAILURE_TEXT[code].format(rows=rows if rows is not None else 0, trace=trace or "unknown")


# The display text beside each file failure code, as E3 states them.
