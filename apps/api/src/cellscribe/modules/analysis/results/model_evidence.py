from collections.abc import Mapping, Sequence
from typing import Any

from cellscribe.modules.analysis.results.evidence import condition_items
from cellscribe.modules.normalisation.service import KpiSetting

SAME = "{name} is {level} against its normal, as in earlier decisions on this cause"
OTHER = "{name} is {level} against its normal, which earlier decisions on this cause rarely show"


def model_items(seen: object, by_code: Mapping[str, KpiSetting], cell_id: int) -> list[dict[str, Any]]:
    if not isinstance(seen, dict):
        return []
    found: list[dict[str, Any]] = []
    for side, wording in (("for", SAME), ("against", OTHER)):
        for each in _listed(seen.get(side)):
            kpi = by_code.get(str(each.get("kpi")))
            if kpi is None:
                continue
            found.append(
                {
                    "side": side,
                    "text": wording.format(name=kpi.name, level=each.get("level")),
                    "facts": [{"kind": "kpi_value", "cell_id": cell_id, "slot": kpi.slot}],
                }
            )
    return found


def _listed(raw: object) -> Sequence[Mapping[str, Any]]:
    return [each for each in raw if isinstance(each, dict)] if isinstance(raw, list) else []


def with_items(stored: Mapping[str, Any], by_code: Mapping[str, KpiSetting], cell_id: int) -> dict[str, Any]:
    own = stored.get("items") or condition_items(stored, by_code, cell_id)
    return {**stored, "items": [*own, *model_items(stored.get("model"), by_code, cell_id)]}


# The evidence lines the cause model adds: KPI levels for and against the top cause, with their facts.
