import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { formatCount } from "@/lib/format";

import type { PlansWords } from "../lib/plans-words";
import type { UsageReport } from "../schemas/usage-schema";
import { UsageFigure } from "./usage-figure";

type UsageTableProps = { usage: UsageReport; words: PlansWords["usage"] };

export function UsageTable({ usage, words }: UsageTableProps) {
  const head = (
    <>
      <TableHeadCell>{words.workspace}</TableHeadCell>
      <TableHeadCell numeric>{words.cells}</TableHeadCell>
      <TableHeadCell numeric>{words.reports}</TableHeadCell>
      <TableHeadCell numeric>{words.tokens}</TableHeadCell>
    </>
  );
  const { totals } = usage;
  return (
    <div className="min-w-0 overflow-hidden rounded-md border border-border max-tablet:hidden">
      <Table head={head} caption={words.caption} framed={false} scroll={false}>
        {usage.data.map((row) => {
          const reason = row.missing_reason?.text ?? null;
          const figure = (value: number | null) => (
            <UsageFigure {...{ value, reason, words }} />
          );
          return (
            <TableRow key={row.workspace_id}>
              <TableCell header>{row.workspace_name}</TableCell>
              <TableCell numeric>{figure(row.active_cells)}</TableCell>
              <TableCell numeric>{figure(row.reports)}</TableCell>
              <TableCell numeric>{figure(row.model_tokens)}</TableCell>
            </TableRow>
          );
        })}
        <TableRow className="font-semibold">
          <TableCell header>{words.total}</TableCell>
          <TableCell numeric>{formatCount(totals.active_cells)}</TableCell>
          <TableCell numeric>{formatCount(totals.reports)}</TableCell>
          <TableCell numeric>{formatCount(totals.model_tokens)}</TableCell>
        </TableRow>
      </Table>
    </div>
  );
}
// J18's usage table (J18 §4): a row per workspace, a dash and its reason where a figure is not counted, and a totals row.
