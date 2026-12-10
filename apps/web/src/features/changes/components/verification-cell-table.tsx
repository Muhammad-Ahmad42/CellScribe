"use client";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { fill } from "../lib/verification-figures";
import { changeText, valueText } from "../lib/verification-text";
import type {
  Verification,
  VerificationCell,
  VerificationKpi,
} from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationCellName } from "./verification-cell-name";
import { VerificationResultPill } from "./verification-result-pill";
import { VerificationRowCard } from "./verification-row-card";

type VerificationCellTableProps = {
  workspaceId: string;
  verification: Verification;
  row: VerificationKpi;
  words: VerificationWords;
};

function figure(value: number | null, unit: string, words: VerificationWords) {
  if (value !== null) return valueText(value, unit, words);
  return (
    <>
      <span aria-hidden="true">{words.dash}</span>
      <VisuallyHidden>{words.tooFew}</VisuallyHidden>
    </>
  );
}

function cardOf(cell: VerificationCell, props: VerificationCellTableProps) {
  const { workspaceId, row, words } = props;
  const unit = row.kpi.unit;
  const line = fill(words.kpis.cardLine, {
    before: valueText(cell.before, unit, words),
    after: valueText(cell.after, unit, words),
    difference: changeText(cell.difference, row.difference_unit, words),
  });
  return (
    <VerificationRowCard
      key={cell.cell.id}
      name={
        <VerificationCellName {...{ workspaceId, cell: cell.cell, words }} />
      }
      mark={<VerificationResultPill result={cell.result} words={words} />}
      line={line}
    />
  );
}

function rowOf(cell: VerificationCell, props: VerificationCellTableProps) {
  const { workspaceId, row, words } = props;
  const unit = row.kpi.unit;
  return (
    <TableRow key={cell.cell.id}>
      <TableCell className="ps-card-inline">
        <VerificationCellName {...{ workspaceId, cell: cell.cell, words }} />
      </TableCell>
      <TableCell numeric>{figure(cell.before, unit, words)}</TableCell>
      <TableCell numeric>{figure(cell.after, unit, words)}</TableCell>
      <TableCell numeric>
        {cell.difference === null
          ? figure(null, unit, words)
          : changeText(cell.difference, row.difference_unit, words)}
      </TableCell>
      <TableCell>
        <VerificationResultPill result={cell.result} words={words} />
      </TableCell>
    </TableRow>
  );
}

export function VerificationCellTable(props: VerificationCellTableProps) {
  const { verification, row, words } = props;
  const { cells } = words;
  const rows = verification.cells.filter(
    (cell) => cell.kpi_code === row.kpi.code,
  );
  const title = fill(cells.title, { kpiName: row.kpi.name });
  const head = [
    cells.cell,
    cells.before,
    cells.after,
    cells.change,
    cells.result,
  ];
  return (
    <Card asChild padding="none" className="flex flex-col">
      <section aria-label={title}>
        <CardHead title={title} className="px-card-inline pt-card-block pb-3" />
        <div className="max-tablet:hidden">
          <Table
            framed={false}
            stickyHead
            density="compact"
            minWidth="card-table"
            caption={fill(cells.caption, { kpiName: row.kpi.name })}
            head={head.map((name, index) => (
              <TableHeadCell key={name} numeric={index > 0 && index < 4}>
                {name}
              </TableHeadCell>
            ))}
          >
            {rows.map((cell) => rowOf(cell, props))}
          </Table>
        </div>
        <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
          {rows.map((cell) => cardOf(cell, props))}
        </ul>
      </section>
    </Card>
  );
}
// D10's By cell (D10 §4, §8): each cell's before, after, change and result for the KPI in ?kpi=, cards on phones.
