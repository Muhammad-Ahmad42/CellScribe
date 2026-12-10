import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import type { ComplianceWords } from "../lib/compliance-words";
import type { PackKpi } from "../schemas/compliance-pack-schema";

type ComplianceKpiDashProps = { kpi: PackKpi; words: ComplianceWords };

export function ComplianceKpiDash({ kpi, words }: ComplianceKpiDashProps) {
  const reason = fillTemplate(words.kpis.dashSpoken, {
    reason: kpi.reason ?? "",
  });
  return (
    <DeferredTooltip content={kpi.reason ?? reason}>
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        <span aria-hidden="true">{words.kpis.dash}</span>
        <VisuallyHidden>{reason}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// A missing result or gap as a dash (G3 §8): its reason in a tooltip and in the cell's accessible name, never a 0.
