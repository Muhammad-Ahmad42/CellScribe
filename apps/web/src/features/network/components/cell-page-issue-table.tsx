import Link from "next/link";

import { SeverityPill } from "@/components/ui/severity-pill";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { TextLink } from "@/components/ui/text-link";
import { hrefFor } from "@/lib/navigation";

import { dayText, fill, pairText } from "../lib/cell-page-figures";
import { verdictText } from "../lib/cell-page-issue-text";
import type { CellIssue } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageIssueCause } from "./cell-page-issue-cause";

type CellPageIssueTableProps = {
  workspaceId: string;
  cell: string;
  issues: CellIssue[];
  words: CellPageWords;
};

export function CellPageIssueTable(props: CellPageIssueTableProps) {
  const { workspaceId, cell, issues, words } = props;
  const own = words.issues;
  const columns = [
    own.day,
    own.kpi,
    own.nowVsNormal,
    own.cause,
    own.verdict,
    own.severity,
    own.status,
  ];
  return (
    <Table
      framed={false}
      minWidth="card-table"
      className="[&_td]:px-2 [&_td]:py-1 [&_th+th]:px-2"
      caption={fill(own.caption, { cell })}
      head={columns.map((column) => (
        <TableHeadCell key={column}>{column}</TableHeadCell>
      ))}
    >
      {issues.map((issue) => (
        <TableRow key={issue.id}>
          <TableCell header>
            <TextLink asChild>
              <Link
                href={hrefFor("worklist.issue", {
                  workspaceId,
                  issueId: issue.id,
                })}
              >
                {dayText(issue.day)}
              </Link>
            </TextLink>
          </TableCell>
          <TableCell className="whitespace-normal">{issue.kpi.name}</TableCell>
          <TableCell className="tabular-nums">
            {pairText(issue.value, issue.normal, issue.kpi.unit, words)}
          </TableCell>
          <TableCell className="whitespace-normal">
            <CellPageIssueCause issue={issue} words={own} />
          </TableCell>
          <TableCell className="whitespace-normal">
            {verdictText(issue, own)}
          </TableCell>
          <TableCell>
            <SeverityPill
              ground
              severity={issue.severity}
              words={words.severity}
              size="sm"
            />
          </TableCell>
          <TableCell>{own.triage[issue.state]}</TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// D5's issue history as a table (D5 §4, §8): day (a link to D4), KPI, now vs normal, cause, verdict, severity and status.
