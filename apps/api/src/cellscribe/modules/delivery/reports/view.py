from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any, Literal

from cellscribe.modules.delivery.reports.schemas import (
    Branding,
    Counts,
    Failure,
    ListName,
    Period,
    Report,
    ReportRead,
    Sheet,
)


def _failure(row: Mapping[str, Any]) -> Failure | None:
    if row["status"] != "failed":
        return None
    return Failure(stage=row["failure_stage"], at=row["failed_at"], reason=row["failure_reason"] or "failed")


def _health_reason(row: Mapping[str, Any]) -> Literal["not_scored_yet", "not_built"] | None:
    if row["health_score"] is not None:
        return None
    return "not_built" if row["status"] == "failed" else "not_scored_yet"


def to_report(row: Mapping[str, Any]) -> Report:
    structure = row["structure"] or {}
    return Report(
        id=row["id"],
        title=row["title"],
        kind=row["kind"],
        period=Period.model_validate({"from": row["period_start"], "to": row["period_end"]}),
        scope=row["scope"],
        created_at=row["created_at"],
        built_at=row["built_at"],
        status=row["status"],
        sent_at=row["sent_at"],
        failed_at=row["failed_at"] if row["status"] == "failed" else None,
        failure=_failure(row),
        recipient_list=None if row["list_name"] is None else ListName(name=row["list_name"]),
        approver_label=None,
        waiting_since=None,
        approval=None,
        health_score=row["health_score"],
        health_reason=_health_reason(row),
        partial=None,
        data_changed_after_sending=False,
        next_due_at=None,
        counts=Counts(**structure.get("counts", {})),
    )


def sheets_of(row: Mapping[str, Any]) -> list[Sheet]:
    found = (row["structure"] or {}).get("sheets", [])
    return [
        Sheet(id=each["id"], kind=each["kind"], title=each["title"], row_count=len(each["rows"]))
        for each in found
    ]


def to_read(row: Mapping[str, Any], display_name: str) -> ReportRead:
    base = to_report(row).model_dump()
    return ReportRead(
        **base,
        checked_at=datetime.now(UTC),
        run_id=row["run_id"],
        load_id=None,
        cells=None,
        branding=Branding(display_name=display_name, logo_url=None),
        sheets=sheets_of(row),
    )


# A report row as the contract's Report and ReportRead: counts and sheets from the frozen manifest.
