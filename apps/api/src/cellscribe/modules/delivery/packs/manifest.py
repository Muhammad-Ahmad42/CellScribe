from collections.abc import Mapping, Sequence
from datetime import date
from typing import Any

from cellscribe.modules.delivery.packs.calc import MAX_CELLS
from cellscribe.modules.delivery.packs.reads import KpiFigures
from cellscribe.modules.delivery.reports.manifest import COLUMNS, manifest_hash

VERSION = 1
SHEET_ROWS = 100


def label_of(first: date, last: date, figures: Sequence[KpiFigures]) -> str:
    when = f"Week {first.isocalendar().week}" if (last - first).days == 6 else f"{first} to {last}"
    names = [each.result.rule.name.lower() for each in figures][:2]
    what = " and ".join(names) if len(figures) <= 2 else "regulator figures"
    return f"{when} · {what} for the regulator"


def _kpi(each: KpiFigures) -> dict[str, Any]:
    rule, found = each.result.rule, each.result
    return {
        "slot": rule.slot,
        "kpi": {"code": rule.code, "name": rule.name, "unit": rule.unit, "better": rule.better},
        "threshold": rule.threshold,
        "result": found.result,
        "gap": found.gap,
        "status": found.status,
        "reason": found.reason,
    }


def _versus(value: float | None, normal: float, unit: str) -> dict[str, Any]:
    return {"type": "versus", "value": value, "normal": normal, "unit": unit, "missing_reason": None}


def _row(number: int, name: str, sub: str, versus: dict[str, Any], severity: str) -> dict[str, Any]:
    return {
        "id": f"r{number}",
        "issue_id": None,
        "cells": {
            "rank": {"type": "rank", "value": number},
            "cell": {"type": "cell", "name": name, "sub": sub},
            "value_vs_normal": versus,
            "severity": {"type": "severity", "value": severity},
        },
    }


def _sheet(sheet_id: str, title: str, rows: list[dict[str, Any]]) -> dict[str, Any]:
    return {"id": sheet_id, "kind": "kpi", "title": title, "columns": list(COLUMNS), "rows": rows}


def _sheets(figures: Sequence[KpiFigures], cells: Mapping[str, Sequence[Mapping[str, Any]]]) -> list[Any]:
    summary = [
        _row(
            n,
            each.result.rule.name,
            each.result.status,
            _versus(each.result.result, each.result.rule.threshold, each.result.rule.unit),
            "major" if each.result.status == "below" else "minor",
        )
        for n, each in enumerate(figures, 1)
    ]
    sheets = [_sheet("regulator-kpis", "Regulator KPIs", summary)]
    for each in figures:
        rule = each.result.rule
        rows = [
            _row(n, line["name"], rule.name, _versus(line["value"], rule.threshold, rule.unit), "major")
            for n, line in enumerate(cells[str(rule.slot)][:SHEET_ROWS], 1)
        ]
        sheets.append(_sheet(f"cells-{rule.slot}", f"Cells pulling {rule.name} down", rows))
    return sheets


def _cells(figures: Sequence[KpiFigures], names: Mapping[int, str]) -> dict[str, list[dict[str, Any]]]:
    return {
        str(each.result.rule.slot): [
            {
                "rank": n,
                "cell_id": line.cell_id,
                "name": names.get(line.cell_id, str(line.cell_id)),
                "value": line.value,
                "drag": line.drag,
            }
            for n, line in enumerate(each.cells[:MAX_CELLS], 1)
        ]
        for each in figures
    }


def _counts(pulled: int) -> dict[str, int]:
    counts = {"issues": pulled, "critical": 0, "major": pulled, "minor": 0}
    return counts | {"approved_notes": 0, "pending_notes": 0, "episodes": 0, "episode_cells": 0}


def build_manifest(
    figures: Sequence[KpiFigures],
    names: Mapping[int, str],
    pack: Mapping[str, Any],
    recipients: list[dict[str, Any]],
    cover: Mapping[str, Any],
) -> dict[str, Any]:
    cells = _cells(figures, names)
    sheets = _sheets(figures, cells)
    return {
        "version": VERSION,
        "kind": "compliance_pack",
        "counts": _counts(sum(each.total for each in figures)),
        "cells": {"reported": len(names), "expected": None},
        "health_score": None,
        "sheets": sheets,
        "pack": {
            **pack,
            "table_count": len(sheets),
            "kpis": [_kpi(each) for each in figures],
            "totals": {str(each.result.rule.slot): each.total for each in figures},
            "cells": cells,
            "recipients": recipients,
            "cover_note": dict(cover),
        },
    }


def digest_of(manifest: Mapping[str, Any]) -> str:
    return "sha256:" + manifest_hash(manifest)


# The frozen pack: KPIs, cells pulling each down, tables for the renderers, recipients and the cover note.
