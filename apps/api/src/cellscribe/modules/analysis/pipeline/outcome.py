from dataclasses import dataclass, field

from cellscribe.modules.analysis.engine.compare import KpiView
from cellscribe.modules.normalisation.service import KpiSetting


@dataclass(frozen=True)
class StepOutcome:
    figure: dict[str, object] | None = None
    warnings: list[dict[str, object]] = field(default_factory=list)


def kpi_view(each: KpiSetting) -> KpiView:
    return KpiView(
        each.slot, each.code, each.name, each.unit, each.better, each.agg, each.weight_slot, each.alarm_at
    )


# What a step reports when it is done: its figure and its warnings.
