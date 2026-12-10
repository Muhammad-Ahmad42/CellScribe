import { FigureLink } from "@/components/ui/figure-link";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate, formatFigure, formatNumber } from "@/lib/format";

import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportSheetNote } from "../schemas/report-sheet-schema";

type Fallback = NonNullable<ReportSheetNote["fallback"]>;

type ReportNoteFactsProps = {
  fallback: Fallback;
  words: PreviewWords;
  onFigure: (factId: string) => void;
};

export function ReportNoteFacts({
  fallback,
  words,
  onFigure,
}: ReportNoteFactsProps) {
  const head = (
    <>
      <TableHeadCell>{words.note.fact}</TableHeadCell>
      <TableHeadCell numeric>{words.note.value}</TableHeadCell>
    </>
  );
  return (
    <>
      <p className="text-prose">{fallback.sentence}</p>
      <Table density="compact" scroll={false} framed={false} head={head}>
        {fallback.facts.map((fact) => {
          const text =
            fact.value === null
              ? words.cells.dash
              : fact.unit === "count"
                ? formatNumber(fact.value)
                : formatFigure(fact.value, fact.unit);
          return (
            <TableRow key={fact.fact_id}>
              <TableCell className="whitespace-normal">{fact.label}</TableCell>
              <TableCell numeric>
                <FigureLink
                  variant="note"
                  aria-haspopup="dialog"
                  aria-label={fillTemplate(words.note.figure, { figure: text })}
                  onClick={() => onFigure(fact.fact_id)}
                >
                  {text}
                </FigureLink>
              </TableCell>
            </TableRow>
          );
        })}
      </Table>
    </>
  );
}
// A note after two failed checks in a report (G2 §4.3; 07 §10): the API's fixed sentence and a compact table of facts, each a figure link.
