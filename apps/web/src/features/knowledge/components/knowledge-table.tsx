import type { AccessWords } from "@/components/feedback/access-words";
import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { DocumentView } from "../lib/knowledge-view";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeRow } from "./knowledge-row";

type KnowledgeTableProps = {
  workspaceId: string;
  rows: readonly DocumentView[];
  words: KnowledgeWords;
  access: AccessWords;
};

export function KnowledgeTable(props: KnowledgeTableProps) {
  const { workspaceId, rows, words, access } = props;
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">
        {columns.document}
      </TableHeadCell>
      <TableHeadCell className="max-desktop:hidden">
        {columns.added}
      </TableHeadCell>
      <TableHeadCell className="max-laptop:hidden">
        {columns.cited}
      </TableHeadCell>
      <TableHeadCell>
        <span className="sr-only">{columns.actions}</span>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      caption={words.caption}
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((view) => (
        <KnowledgeRow key={view.id} {...{ workspaceId, view, words, access }} />
      ))}
    </Table>
  );
}
// D12's table (D12 §4): Document, Added and Cited in, the last two folding under the title on narrower screens.
