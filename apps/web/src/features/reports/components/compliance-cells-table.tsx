"use client";

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate, formatNumber } from "@/lib/format";

import type { ComplianceWords } from "../lib/compliance-words";
import type { PackCell } from "../schemas/compliance-pack-schema";
import { ComplianceCellName } from "./compliance-cell-name";
import { ComplianceCellValue } from "./compliance-cell-value";

type ComplianceCellsTableProps = {
  workspaceId: string;
  rows: readonly PackCell[];
  unit: string;
  words: ComplianceWords;
};

const points = (cell: PackCell, words: ComplianceWords) =>
  fillTemplate(words.cells.points, { value: formatNumber(cell.drag, 2) });

export function ComplianceCellsTable(props: ComplianceCellsTableProps) {
  const { workspaceId, rows, unit, words } = props;
  const { cells: w } = words;
  const head = (
    <>
      <TableHeadCell scope="col" numeric>
        {w.rank}
      </TableHeadCell>
      <TableHeadCell scope="col">{w.cell}</TableHeadCell>
      <TableHeadCell scope="col" numeric>
        {w.result}
      </TableHeadCell>
      <TableHeadCell scope="col" numeric>
        {w.drag}
      </TableHeadCell>
    </>
  );
  return (
    <>
      <div className="max-tablet:hidden">
        <Table head={head} caption={w.caption} density="compact" stickyHead>
          {rows.map((cell) => (
            <TableRow key={cell.rank}>
              <TableCell numeric>{cell.rank}</TableCell>
              <TableCell className="font-medium">
                <ComplianceCellName
                  workspaceId={workspaceId}
                  cell={cell.cell}
                />
              </TableCell>
              <TableCell numeric>
                <ComplianceCellValue cell={cell} unit={unit} words={words} />
              </TableCell>
              <TableCell numeric>{points(cell, words)}</TableCell>
            </TableRow>
          ))}
        </Table>
      </div>
      <ol className="flex flex-col gap-2 tablet:hidden" aria-label={w.caption}>
        {rows.map((cell) => (
          <li
            key={cell.rank}
            className="flex flex-col gap-1 rounded-md border border-border px-card-compact-inline py-3"
          >
            <span className="flex items-center justify-between gap-2 font-semibold tabular-nums">
              <span className="flex gap-2">
                <span className="text-text-muted">{cell.rank}</span>
                <ComplianceCellName
                  workspaceId={workspaceId}
                  cell={cell.cell}
                />
              </span>
              <ComplianceCellValue cell={cell} unit={unit} words={words} />
            </span>
            <span className="text-meta text-text-muted tabular-nums">
              {fillTemplate(w.phoneDrag, {
                value: formatNumber(cell.drag, 2),
              })}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
// G3's cells table (G3 §4): rank, cell, result and how far each pulls the average down; cards on a phone.
