import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { formatFigure, formatNumber, isWordUnit } from "@/lib/format";

import type { AnalysesWords } from "../lib/analyses-words";
import type { KeyKpi } from "../schemas/network-schema";

type KpiFigureProps = {
  kpi: Pick<KeyKpi, "value" | "unit">;
  words: AnalysesWords["kpis"];
};

export function KpiFigure({ kpi, words }: KpiFigureProps) {
  const { value, unit } = kpi;
  if (value === null) {
    return (
      <DeferredTooltip content={words.missing}>
        <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
          <span aria-hidden="true">{words.dash}</span>
          <VisuallyHidden>{words.missing}</VisuallyHidden>
        </span>
      </DeferredTooltip>
    );
  }
  if (!isWordUnit(unit)) return formatFigure(value, unit);
  const figure = `${formatNumber(value)} `;
  return (
    <>
      {figure}
      <span className="text-figure-unit text-text-muted">{unit}</span>
    </>
  );
}
// A key KPI's figure: "51.5%", "41 Mbps" with its unit in Mist, or a dash with its reason when the day has no value, never a zero.
