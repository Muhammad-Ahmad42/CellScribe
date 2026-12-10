import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { JobsWords } from "../lib/jobs-words";
import type { JobRowView } from "../lib/jobs-view";
import { JobRow } from "./job-row";

type JobsTableProps = {
  rows: readonly JobRowView[];
  words: JobsWords;
  pending: readonly string[];
  hintId: string;
  onRetry: (row: JobRowView) => void;
};

export function JobsTable({
  rows,
  words,
  pending,
  hintId,
  onRetry,
}: JobsTableProps) {
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.job}</TableHeadCell>
      <TableHeadCell>{columns.step}</TableHeadCell>
      <TableHeadCell>{columns.state}</TableHeadCell>
      <TableHeadCell numeric>{columns.attempt}</TableHeadCell>
      <TableHeadCell numeric>{columns.when}</TableHeadCell>
      <TableHeadCell numeric>
        <VisuallyHidden>{words.retry}</VisuallyHidden>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      caption={words.caption}
      aria-describedby={hintId}
      minWidth="approval-table"
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <JobRow
          key={row.id}
          row={row}
          words={words}
          pending={pending.includes(row.id)}
          onRetry={() => onRetry(row)}
        />
      ))}
    </Table>
  );
}
// F4's table (F4 §4): sticky header, 48-high rows, figures at the end, scrolling sideways in its frame when narrow.
