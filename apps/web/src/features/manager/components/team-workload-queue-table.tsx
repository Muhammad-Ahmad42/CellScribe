import Link from "next/link";

import { SeverityPill } from "@/components/ui/severity-pill";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { TOUCH_AREA } from "@/components/ui/touch-target";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { waitText } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { PersonRef, QueueIssue } from "../schemas/team-workload-schema";
import { TeamWorkloadReassign } from "./team-workload-reassign";

export type QueueRowsProps = {
  workspaceId: string;
  name: string;
  issues: readonly QueueIssue[];
  words: TeamWorkloadWords;
  now: number;
  people: readonly PersonRef[];
  busy: string | null;
  onPick: (issue: QueueIssue, person: PersonRef) => void;
};

export function TeamWorkloadQueueTable(props: QueueRowsProps) {
  const { workspaceId, name, issues, words, now, people, busy, onPick } = props;
  const { queue } = words;
  const head = (
    <>
      <TableHeadCell>{queue.cell}</TableHeadCell>
      <TableHeadCell>{queue.severity}</TableHeadCell>
      <TableHeadCell numeric>{queue.waiting}</TableHeadCell>
      <TableHeadCell numeric>
        <span className="sr-only">{words.columns.action}</span>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      density="compact"
      caption={fillTemplate(queue.caption, { name })}
      head={head}
    >
      {issues.map((issue) => (
        <TableRow key={issue.issue_id}>
          <TableCell>
            <Link
              href={hrefFor("worklist.issue", {
                workspaceId,
                issueId: issue.issue_id,
              })}
              className={`${TOUCH_AREA} rounded-sm font-medium text-primary-text underline focus-visible:focus-ring`}
            >
              {issue.cell.name}
            </Link>
            <span className="ms-1 text-text-muted">
              {fillTemplate(queue.afterCell, { kpi: issue.kpi.name })}
            </span>
          </TableCell>
          <TableCell>
            <SeverityPill severity={issue.severity} words={queue.severities} />
          </TableCell>
          <TableCell numeric>
            {waitText(words, issue.waiting_since, now)}
          </TableCell>
          <TableCell numeric>
            <TeamWorkloadReassign
              {...{ issue, words, people }}
              busy={busy === issue.issue_id}
              onPick={(person) => onPick(issue, person)}
            />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// A person's queue on tablet and wider (H2 §4): compact rows of cell and KPI, severity, how long it waited, and Reassign.
