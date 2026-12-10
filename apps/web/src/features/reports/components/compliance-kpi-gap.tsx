import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { gapText } from "../lib/compliance-view";
import type { ComplianceWords } from "../lib/compliance-words";
import type { PackKpi } from "../schemas/compliance-pack-schema";
import { ComplianceKpiDash } from "./compliance-kpi-dash";

type ComplianceKpiGapProps = { kpi: PackKpi; words: ComplianceWords };

export function ComplianceKpiGap({ kpi, words }: ComplianceKpiGapProps) {
  const gap = gapText(kpi.gap, words);
  if (!gap) return <ComplianceKpiDash kpi={kpi} words={words} />;
  return (
    <>
      <span aria-hidden="true">{gap.shown}</span>
      <VisuallyHidden>{gap.spoken}</VisuallyHidden>
    </>
  );
}
// A KPI's gap in points (G3 §8): its sign also as a word for a screen reader, or a dash with its reason.
