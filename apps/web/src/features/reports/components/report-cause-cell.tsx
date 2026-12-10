import { statusUnknownGlyph } from "@/components/ui/icons";
import { Confidence } from "@/components/ui/confidence";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportSheetCell } from "../schemas/report-sheet-schema";

type Cause = Extract<ReportSheetCell, { type: "cause" }>;

type ReportCauseCellProps = {
  cell: Cause;
  words: PreviewWords["cells"];
};

export function ReportCauseCell({ cell, words }: ReportCauseCellProps) {
  if ("not_enough_data" in cell) {
    return (
      <Pill tone="outline" icon={statusUnknownGlyph}>
        {words.notEnoughData}
      </Pill>
    );
  }
  const values = { word: cell.confidence_word, pct: cell.confidence_pct };
  return (
    <span
      className="inline-flex flex-col"
      aria-label={fillTemplate(words.cause, {
        family: cell.family,
        word: cell.confidence_word.toLowerCase(),
        pct: cell.confidence_pct,
      })}
    >
      <span className="font-medium">{cell.family}</span>
      <Confidence value={cell.confidence_pct}>
        {fillTemplate(words.confidence, values)}
      </Confidence>
    </span>
  );
}
// A row's likely cause (G2 §6; I9): the family over the confidence meter with its word and percentage, or "Not enough data".
