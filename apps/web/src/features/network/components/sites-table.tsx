import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { SitesRowView } from "../lib/sites-view";
import type { SitesWords } from "../lib/sites-words";
import { SitesRow } from "./sites-row";

type SitesTableProps = {
  workspaceId: string;
  rows: readonly SitesRowView[];
  words: SitesWords;
  correctReason: string | undefined;
  onCorrect: (cellId: number) => void;
};

export function SitesTable(props: SitesTableProps) {
  const { rows, words } = props;
  const { table } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{table.cell}</TableHeadCell>
      <TableHeadCell>{table.site}</TableHeadCell>
      <TableHeadCell className="max-desktop:hidden">
        {table.group}
      </TableHeadCell>
      <TableHeadCell numeric className="max-laptop:hidden">
        {table.azimuth}
      </TableHeadCell>
      <TableHeadCell numeric className="max-laptop:hidden">
        {table.neighbours}
      </TableHeadCell>
      <TableHeadCell className="pe-card-inline">
        <VisuallyHidden>{table.actions}</VisuallyHidden>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      caption={<VisuallyHidden>{table.caption}</VisuallyHidden>}
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <SitesRow
          key={row.id}
          row={row}
          workspaceId={props.workspaceId}
          words={words}
          correctReason={props.correctReason}
          onCorrect={props.onCorrect}
        />
      ))}
    </Table>
  );
}
// J9's table (J9 §4.6, §12): a hidden caption, a sticky header, columns folding at 1280 and 1024, hidden on phones for the cards.
