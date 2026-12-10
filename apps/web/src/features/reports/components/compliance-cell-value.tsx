import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, formatFigure } from "@/lib/format";

import type { ComplianceWords } from "../lib/compliance-words";
import type { PackCell } from "../schemas/compliance-pack-schema";

type ComplianceCellValueProps = {
  cell: PackCell;
  unit: string;
  words: ComplianceWords;
};

export function ComplianceCellValue({
  cell,
  unit,
  words,
}: ComplianceCellValueProps) {
  if (cell.value !== null) return <>{formatFigure(cell.value, unit, 1)}</>;
  const reason = fillTemplate(words.kpis.dashSpoken, {
    reason: cell.missing_reason?.text ?? "",
  });
  return (
    <>
      <span aria-hidden="true">{words.kpis.dash}</span>
      <VisuallyHidden>{reason}</VisuallyHidden>
    </>
  );
}
// A cell's value in G3's table (G3 §8): one decimal and the KPI's unit, or a dash with its reason, never 0.
