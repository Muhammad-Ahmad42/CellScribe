import type { ReportListWords } from "../lib/report-list-words";
import type { RowView } from "../lib/report-list-view";
import { ReportCard } from "./report-card";

type ReportsCardsProps = { rows: readonly RowView[]; words: ReportListWords };

export function ReportsCards({ rows, words }: ReportsCardsProps) {
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li key={row.id} data-report={row.id}>
          <ReportCard row={row} words={words} />
        </li>
      ))}
    </ul>
  );
}
// G1's rows as cards on a phone (G1 §10), one list item each; the table hides at the same width.
