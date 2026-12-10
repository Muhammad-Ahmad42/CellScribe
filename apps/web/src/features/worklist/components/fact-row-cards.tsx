import { Card } from "@/components/ui/card";

import { cellOf, columnTitle, marksOf, rowName } from "../lib/fact-cells";
import type { FigureSourceWords } from "../lib/figure-source-words";
import type { Fact, FactRow } from "../lib/worklist-types";
import { FactValue } from "./fact-value";

type FactRowCardsProps = {
  fact: Fact;
  rows: readonly FactRow[];
  own: FigureSourceWords;
  zone: string;
};

export function FactRowCards({ fact, rows, own, zone }: FactRowCardsProps) {
  const columns = fact.rows?.columns ?? [];
  const labelOf = (key: string) => `${columnTitle(key, fact, own)}: `;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0 tablet:hidden">
      {rows.map((row) => (
        <li key={`${row.load_id}-${row.file_row}`}>
          <Card
            tone="flat"
            className="flex flex-col gap-1 px-card-compact-inline py-3"
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-semibold tabular-nums">
                {rowName(row, own)}
              </span>
              <span className="text-meta text-text-muted">
                {marksOf(row, own).join(", ")}
              </span>
            </span>
            {columns.map((column) => (
              <span key={column.key} className="text-secondary tabular-nums">
                {labelOf(column.key)}
                <FactValue cell={cellOf(row, column, own, zone)} />
              </span>
            ))}
          </Card>
        </li>
      ))}
    </ul>
  );
}
// O5's rows on a phone (O5 §10; the Tables board): a card per row, "Row 14,220" with its marks, then a line for each column.
