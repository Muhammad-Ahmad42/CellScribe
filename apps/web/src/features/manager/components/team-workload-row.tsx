import type { ReactNode } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, formatCount } from "@/lib/format";

import { minutesText, personName, waitText } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { WorkloadRow } from "../schemas/team-workload-schema";
import { TeamWorkloadPersonButton } from "./team-workload-person-button";

export type RowAccess = { allowed: boolean; reason?: string };

type RowProps = {
  row: WorkloadRow;
  words: TeamWorkloadWords;
  now: number;
  open: boolean;
  panelId: string;
  access: RowAccess;
  windowDays: number;
  onToggle: () => void;
  panel: ReactNode;
};

export function TeamWorkloadRow({
  row,
  words,
  now,
  open,
  panelId,
  access,
  windowDays,
  onToggle,
  panel,
}: RowProps) {
  const name = personName(row, words);
  const wait = row.longest_wait;
  const turnaround = row.approval_turnaround_min;
  return (
    <>
      <TableRow>
        <TableCell header className="ps-card-inline">
          <TeamWorkloadPersonButton
            {...{ row, words, open, panelId, onToggle }}
          />
        </TableCell>
        <TableCell numeric>{formatCount(row.open_issues)}</TableCell>
        <TableCell numeric>{formatCount(row.notes_waiting)}</TableCell>
        <TableCell numeric>{formatCount(row.approvals_waiting)}</TableCell>
        <TableCell numeric>
          {wait ? (
            <span className="flex flex-col">
              <span>{waitText(words, wait.since, now)}</span>
              <span className="text-meta text-text-muted">
                {words.wait[wait.kind]}
              </span>
            </span>
          ) : (
            <span aria-label={words.wait.none}>{words.dash}</span>
          )}
        </TableCell>
        <TableCell numeric>
          {minutesText(words, turnaround)}
          {turnaround === null && row.person ? (
            <VisuallyHidden>
              {fillTemplate(words.wait.noDecisions, { days: windowDays })}
            </VisuallyHidden>
          ) : null}
        </TableCell>
        <TableCell numeric className="pe-card-inline">
          {row.open_issues > 0 ? (
            <ActionButton
              kind="tertiary"
              size="sm"
              allowed={access.allowed}
              reason={access.reason}
              aria-label={fillTemplate(words.queue.reassignPerson, { name })}
              onClick={open ? undefined : onToggle}
            >
              {words.queue.reassign}
            </ActionButton>
          ) : null}
        </TableCell>
      </TableRow>
      {open ? (
        <tr>
          <td colSpan={7} className="p-0">
            {panel}
          </td>
        </tr>
      ) : null}
    </>
  );
}
// One person's row of the People table (H2 §4): the name that opens the queue, the figures, the longest wait, and Reassign.
