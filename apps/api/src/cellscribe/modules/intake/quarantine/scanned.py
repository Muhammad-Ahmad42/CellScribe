from cellscribe.modules.intake.quarantine.repository import AttachmentRow, HoldRow


def is_unscanned(row: HoldRow, files: list[AttachmentRow]) -> bool:
    if "scan_unavailable" in row.reason_codes:
        return True
    if any(item.scan != "clean" or item.verdict == "not_checked" for item in files):
        return True
    limits = "archive_limits" in row.reason_codes
    return limits and not any(item.verdict == "archive_limits" for item in files)


# Whether any part of a held email was never fully scanned.
