import hashlib
import json
from collections.abc import Mapping, Sequence
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.service import WorstCell
from cellscribe.modules.delivery.reports.analysis_reads import DayRun, worst_cells
from cellscribe.modules.delivery.reports.scope import apply, load_scope

VERSION = 1
COLUMNS = (
    {"key": "rank", "label": "#", "type": "rank", "align": "end"},
    {"key": "cell", "label": "Cell", "type": "cell", "align": "start"},
    {"key": "value_vs_normal", "label": "Value vs normal", "type": "versus", "align": "end"},
    {"key": "impact", "label": "Impact", "type": "count", "align": "end"},
    {"key": "severity", "label": "Severity", "type": "severity", "align": "start"},
)


def _cells(each: WorstCell) -> dict[str, Any]:
    missing = None if each.value is not None else "no_data"
    found: dict[str, Any] = {
        "rank": {"type": "rank", "value": each.rank},
        "cell": {"type": "cell", "name": each.cell_name, "sub": each.kpi_name},
        "value_vs_normal": {
            "type": "versus",
            "value": each.value,
            "normal": each.normal,
            "unit": each.unit or "-",
            "missing_reason": missing,
        },
        "severity": {"type": "severity", "value": each.severity},
    }
    if each.impact_count is not None and each.impact_unit:
        found["impact"] = {"type": "count", "value": each.impact_count, "noun": each.impact_unit}
    return found


def _sheet(run: DayRun, rows: Sequence[WorstCell]) -> dict[str, Any]:
    day = run.day.isoformat()
    return {
        "id": f"issues-{day}",
        "kind": "kpi",
        "title": f"Issues {day}",
        "columns": list(COLUMNS),
        "rows": [{"id": f"r{n}", "issue_id": None, "cells": _cells(each)} for n, each in enumerate(rows, 1)],
    }


def _counts(rows: Sequence[WorstCell]) -> dict[str, int]:
    by = {name: sum(1 for each in rows if each.severity == name) for name in ("critical", "major", "minor")}
    return {
        "issues": len(rows),
        **by,
        "approved_notes": 0,
        "pending_notes": 0,
        "episodes": 0,
        "episode_cells": 0,
    }


async def build_manifest(
    session: AsyncSession, runs: Sequence[DayRun], scope: Mapping[str, Any] | None = None
) -> dict[str, Any]:
    sheets, every = [], []
    chosen = await load_scope(session, scope)
    for run in runs:
        rows = (
            apply(await worst_cells(session, run.day), chosen)
            if scope
            else await worst_cells(session, run.day)
        )
        sheets.append(_sheet(run, rows))
        every.extend(rows)
    scores = [each.health_score for each in runs if each.health_score is not None]
    return {
        "version": VERSION,
        "days": [{"day": each.day.isoformat(), "run_id": str(each.run_id)} for each in runs],
        "counts": _counts(every),
        "cells": {"reported": max((each.cell_count for each in runs), default=0), "expected": None},
        "health_score": min(scores) if scores else None,
        "sheets": sheets,
    }


def manifest_hash(manifest: Mapping[str, Any]) -> str:
    raw = json.dumps(manifest, sort_keys=True, separators=(",", ":"), ensure_ascii=True)
    return hashlib.sha256(raw.encode()).hexdigest()


# The frozen report: counts, per-day sheets of the worst cells, and the SHA-256 of that manifest (R12).
