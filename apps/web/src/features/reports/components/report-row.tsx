import Link from "next/link";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { RowView } from "../lib/report-list-view";
import { ReportHealthCell } from "./report-health-cell";
import { ReportScopeCell } from "./report-scope-cell";
import { ReportStateCell } from "./report-state-cell";

type ReportRowProps = { row: RowView; dash: string };

export function ReportRow({ row, dash }: ReportRowProps) {
  return (
    <TableRow data-report={row.id}>
      <TableCell className="ps-card-inline">
        <span className="flex flex-col">
          <Link
            href={row.href}
            data-report-title
            className="rounded-sm font-medium text-primary-text focus-visible:focus-ring"
          >
            {row.title}
          </Link>
          <span className="text-meta text-text-muted">{row.sub}</span>
        </span>
      </TableCell>
      <TableCell className="tabular-nums">{row.period}</TableCell>
      <TableCell>
        <ReportScopeCell scope={row.scope} />
      </TableCell>
      <TableCell numeric>
        <ReportHealthCell row={row} dash={dash} />
      </TableCell>
      <TableCell>
        <ReportStateCell row={row} />
      </TableCell>
    </TableRow>
  );
}
// One report's row in G1's table (G1 §4): the title as the link, period, scope, data health and state.
