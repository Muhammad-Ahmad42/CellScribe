"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { fillTemplate } from "@/lib/format";
import type { Resource } from "@/lib/store";

import type { LoadHealthWords } from "../lib/load-health-words";
import { cellViewOf } from "../lib/load-health-cell-view";
import type { CellList } from "../store/load-cells-store";
import { LoadHealthCellCard } from "./load-health-cell-card";
import { LoadHealthCellRow } from "./load-health-cell-row";

type Access = { allowed: boolean; reason: string | null };

type LoadHealthCellsBodyProps = {
  resource: Resource<CellList>;
  words: LoadHealthWords["cells"];
  access: AccessWords;
  expected: number;
  find: string;
  excluded: readonly number[];
  may: Access;
  onToggle: (cellId: number, name: string, included: boolean) => void;
  onClear: () => void;
  onRetry: () => void;
};

const ROWS = [0, 1, 2, 3] as const;

export function LoadHealthCellsBody(props: LoadHealthCellsBodyProps) {
  const { resource, words, find, excluded, may, expected } = props;
  const { columns } = words;
  const list = resource.data;
  if (!list && resource.status === "error") {
    return (
      <PartError
        className="m-4 panel-backdrop-none"
        title={words.error}
        error={resource.error}
        access={props.access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!list) {
    return (
      <div aria-busy="true" className="flex flex-col gap-3 px-4 pb-4">
        {ROWS.map((row) => (
          <Skeleton key={row} className="h-3 w-full" />
        ))}
      </div>
    );
  }
  if (list.items.length === 0 && find === "") {
    return (
      <EmptyState
        className="m-4 panel-backdrop-none"
        title={words.emptyTitle}
        description={fillTemplate(words.emptyLine, { expected })}
      />
    );
  }
  if (list.items.length === 0) {
    return (
      <EmptyState
        className="m-4 panel-backdrop-none"
        title={fillTemplate(words.noMatchTitle, { q: find })}
        description={words.noMatchLine}
        actionLabel={words.clear}
        onAction={props.onClear}
      />
    );
  }
  const views = list.items.map((cell) => cellViewOf(cell, words));
  const checkOf = (id: number, name: string) => ({
    included: !excluded.includes(id),
    allowed: may.allowed,
    reason: may.reason,
    onChange: (included: boolean) => props.onToggle(id, name, included),
  });
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.cell}</TableHeadCell>
      <TableHeadCell numeric>{columns.days}</TableHeadCell>
      <TableHeadCell numeric>{columns.missing}</TableHeadCell>
      <TableHeadCell numeric>{columns.outage}</TableHeadCell>
      <TableHeadCell numeric>{columns.slashZero}</TableHeadCell>
      <TableHeadCell numeric>{columns.nil}</TableHeadCell>
      <TableHeadCell numeric className="pe-card-inline">
        {columns.include}
      </TableHeadCell>
    </>
  );
  return (
    <>
      <Table
        framed={false}
        stickyHead
        caption={words.caption}
        minWidth="issues-table"
        head={head}
        className="max-tablet:hidden"
      >
        {views.map((cell) => (
          <LoadHealthCellRow
            key={cell.id}
            cell={cell}
            check={checkOf(cell.id, cell.name)}
          />
        ))}
      </Table>
      <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
        {views.map((cell) => (
          <li key={cell.id}>
            <LoadHealthCellCard
              cell={cell}
              check={checkOf(cell.id, cell.name)}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
// The Cells frame's body (E4 §8): rows while loading, the error of this part alone, the two empty states, then the table and its cards.
