import { SeverityPill } from "@/components/ui/severity-pill";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { IssueRow } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";
import { NoteMark } from "./note-mark";
import { NowVsNormal } from "./now-vs-normal";
import { CauseButton } from "./cause-button";
import { CellName } from "./cell-name";
import { ImpactCell } from "./impact-cell";
import { RankCell } from "./run-issue-cells";
import { Head } from "./run-issues-head";

type RunIssuesGridProps = {
  workspaceId: string;
  rows: readonly IssueRow[];
  words: RunIssuesWords;
  labelledBy: string;
  onCause?: (row: IssueRow) => void;
};

export function RunIssuesGrid({
  workspaceId,
  rows,
  words,
  labelledBy,
  onCause,
}: RunIssuesGridProps) {
  const { shared } = words;
  return (
    <Table
      framed={false}
      stickyHead
      aria-labelledby={labelledBy}
      minWidth="issues-table"
      head={<Head words={words} />}
      className="relative max-tablet:hidden [&_td+td]:px-2 [&_th+th]:px-2"
    >
      {rows.map((row) => (
        <TableRow key={row.id}>
          <TableCell className="ps-card-inline">
            <RankCell row={row} words={words} />
          </TableCell>
          <TableCell>
            <CellName row={row} words={words} workspaceId={workspaceId} />
          </TableCell>
          <TableCell className="min-w-kpi-name-min whitespace-normal">
            {row.kpi_name}
          </TableCell>
          <TableCell numeric className="whitespace-normal">
            <NowVsNormal
              value={row.value}
              normal={row.normal}
              unit={row.unit}
              missingReason={row.missing_reason}
              words={shared}
            />
          </TableCell>
          <TableCell numeric>
            <ImpactCell row={row} words={words} />
          </TableCell>
          <TableCell>
            <CauseButton
              row={row}
              words={words}
              onOpen={onCause && (() => onCause(row))}
            />
          </TableCell>
          <TableCell>
            <SeverityPill severity={row.severity} words={shared.severity} />
          </TableCell>
          <TableCell>
            <NoteMark workspaceId={workspaceId} row={row} words={shared} />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// E6's issues table (E6 §4): rank, cell and episode, KPI, now against normal, impact, cause, severity and note, 48-high rows.
