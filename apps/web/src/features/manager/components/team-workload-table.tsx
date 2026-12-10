import { type ReactNode, useId } from "react";

import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { queueKey } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { WorkloadRow } from "../schemas/team-workload-schema";
import { type RowAccess, TeamWorkloadRow } from "./team-workload-row";

type TableProps = {
  rows: readonly WorkloadRow[];
  words: TeamWorkloadWords;
  now: number;
  person: string | null;
  access: RowAccess;
  windowDays: number;
  onPerson: (id: string | null) => void;
  panel: (row: WorkloadRow, panelId: string) => ReactNode;
};

export function TeamWorkloadTable({
  rows,
  words,
  now,
  person,
  access,
  windowDays,
  onPerson,
  panel,
}: TableProps) {
  const panelId = useId();
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.person}</TableHeadCell>
      <TableHeadCell numeric>{columns.openIssues}</TableHeadCell>
      <TableHeadCell numeric>{columns.notes}</TableHeadCell>
      <TableHeadCell numeric>{columns.approvals}</TableHeadCell>
      <TableHeadCell numeric>{columns.longestWait}</TableHeadCell>
      <TableHeadCell numeric>{columns.turnaround}</TableHeadCell>
      <TableHeadCell numeric className="pe-card-inline">
        <span className="sr-only">{columns.action}</span>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      caption={words.people.caption}
      aria-label={words.people.region}
      minWidth="approval-table"
      head={head}
    >
      {rows.map((row) => {
        const key = queueKey(row);
        const open = person === key;
        return (
          <TeamWorkloadRow
            key={key}
            {...{ row, words, now, access, windowDays }}
            open={open}
            panelId={panelId}
            onToggle={() => onPerson(open ? null : key)}
            panel={open ? panel(row, panelId) : null}
          />
        );
      })}
    </Table>
  );
}
// The People table (H2 §4): a row per person and "Not assigned", the open one followed by its queue panel, in a frame that scrolls.
