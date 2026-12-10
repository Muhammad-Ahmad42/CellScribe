"use client";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { formatInstantDayWithYear } from "@/lib/format";

import type { RowEvents, RowView } from "../lib/access-row-view";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import { PersonName } from "./person-name";
import { RoleCell } from "./role-cell";
import { RowActions } from "./row-actions";

export type MembershipRowProps = RowView &
  RowEvents & { words: WorkspaceAccessWords["table"]; zone: string };

const FIRST = "ps-card-compact-inline";
const LAST = "pe-card-compact-inline";

export function MembershipRow(props: MembershipRowProps) {
  const { words, row, own, editing, roles, busy, locked, zone } = props;
  return (
    <TableRow data-access-row={row.id}>
      <TableCell className={`overflow-hidden ${FIRST}`}>
        <PersonName person={row.user} you={own ? words.you : null} />
      </TableCell>
      <TableCell className="wrap-anywhere whitespace-normal">
        {row.workspace.name}
      </TableCell>
      <TableCell className="whitespace-normal">
        <RoleCell
          {...{ words, row, editing, roles }}
          busy={busy === "changing"}
          onSave={(role) => props.onSave(row, role)}
          onCancel={props.onCancel}
        />
      </TableCell>
      <TableCell className="tabular-nums">
        {formatInstantDayWithYear(row.started_at, zone)}
      </TableCell>
      <TableCell className={LAST}>
        {editing ? null : (
          <RowActions
            {...{ words, row, busy, locked }}
            onChange={() => props.onEdit(row)}
            onRemove={(trigger) => props.onRemove(row, trigger)}
          />
        )}
      </TableCell>
    </TableRow>
  );
}
// One membership in I2's table (I2 §4): person and email, workspace, role or its editor, since, and the row's actions.
