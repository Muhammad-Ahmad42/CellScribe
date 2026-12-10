import { Pill } from "@/components/ui/pill";

import { KPI_PILLS } from "../lib/compliance-view";
import type { ComplianceWords } from "../lib/compliance-words";
import type { PackKpi } from "../schemas/compliance-pack-schema";

type ComplianceKpiPillProps = { kpi: PackKpi; words: ComplianceWords };

export function ComplianceKpiPill({ kpi, words }: ComplianceKpiPillProps) {
  return <Pill {...KPI_PILLS[kpi.status]}>{words.kpis[kpi.status]}</Pill>;
}
// A KPI's status pill (G3 §8): meets, below or not enough data, each an icon or outline and a word.
