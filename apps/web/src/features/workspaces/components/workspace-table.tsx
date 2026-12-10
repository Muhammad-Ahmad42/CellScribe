import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { OrganisationWorkspacesWords } from "../lib/organisation-workspaces-words";
import type { WorkspaceRowView } from "../lib/workspace-row-view";
import { LoadStatePill } from "./load-state-pill";
import { WorkspaceNameCell } from "./workspace-name-cell";
import { WorkspaceRowActions } from "./workspace-row-actions";

export type WorkspaceRowsProps = {
  rows: readonly WorkspaceRowView[];
  words: OrganisationWorkspacesWords;
  caption: string;
  busyId: string | null;
  onAssign: (row: WorkspaceRowView) => void;
};

export function WorkspaceTable(props: WorkspaceRowsProps) {
  const { rows, words, caption, busyId, onAssign } = props;
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">
        {columns.workspace}
      </TableHeadCell>
      <TableHeadCell>{columns.region}</TableHeadCell>
      <TableHeadCell numeric>{columns.people}</TableHeadCell>
      <TableHeadCell>{columns.load}</TableHeadCell>
      <TableHeadCell className="pe-card-inline">
        <VisuallyHidden>{columns.actions}</VisuallyHidden>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      caption={caption}
      minWidth="approval-table"
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <TableRow key={row.id} data-workspace={row.id}>
          <TableCell className="ps-card-inline">
            <WorkspaceNameCell row={row} words={words} />
          </TableCell>
          <TableCell>{row.region}</TableCell>
          <TableCell numeric>{row.people}</TableCell>
          <TableCell>
            <LoadStatePill load={row.load} dash={words.dash} />
          </TableCell>
          <TableCell className="py-2 pe-card-inline whitespace-normal">
            <WorkspaceRowActions
              row={row}
              busy={busyId === row.id}
              locked={busyId !== null}
              onAssign={onAssign}
            />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// I1's table (I1 §4): sticky header, hidden caption, people at the end in tabular numerals, load, and the actions that wrap.
