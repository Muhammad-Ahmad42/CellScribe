import { Sparkline } from "@/components/data-viz/sparkline";
import { SeverityPill } from "@/components/ui/severity-pill";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { sparkScale } from "../lib/spark-scale";
import type { IssueRow } from "../lib/worklist-types";
import type { TopIssuesWords } from "../lib/worklist-words";
import { CauseSummary } from "./cause-summary";
import { IssueLink } from "./issue-link";
import { NowVsNormal } from "./now-vs-normal";

type TopIssuesTableProps = {
  workspaceId: string;
  rows: readonly IssueRow[];
  words: TopIssuesWords;
};

export function TopIssuesTable({
  workspaceId,
  rows,
  words,
}: TopIssuesTableProps) {
  const { own, shared } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{own.cell}</TableHeadCell>
      <TableHeadCell>{own.kpi}</TableHeadCell>
      <TableHeadCell numeric>{own.nowVsNormal}</TableHeadCell>
      <TableHeadCell>{own.trend}</TableHeadCell>
      <TableHeadCell>{own.cause}</TableHeadCell>
      <TableHeadCell>{own.severity}</TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      aria-label={own.tableLabel}
      minWidth="card-table"
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <TableRow key={row.id}>
          <TableCell className="ps-card-inline">
            <IssueLink workspaceId={workspaceId} issueId={row.id}>
              {row.cell_name}
            </IssueLink>
          </TableCell>
          <TableCell>{row.kpi_name}</TableCell>
          <TableCell numeric>
            <NowVsNormal
              value={row.value}
              normal={row.normal}
              unit={row.unit}
              missingReason={row.missing_reason}
              words={shared}
            />
          </TableCell>
          <TableCell>
            <Sparkline
              values={row.trend.values}
              band={row.trend.band ?? undefined}
              domain={sparkScale(row.trend, "row")}
            />
          </TableCell>
          <TableCell>
            <CauseSummary cause={row.likely_cause} words={shared} />
          </TableCell>
          <TableCell>
            <SeverityPill severity={row.severity} words={shared.severity} />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// D1's Top issues table (D1 §4): cell, KPI, now against normal, the 14-day sparkline, the likely cause and the severity.
