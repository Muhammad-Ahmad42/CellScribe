import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import type { TypeView } from "../lib/overview-view";
import type { OverviewWords } from "../lib/overview-words";
import { TypeLink } from "./type-link";

type TypeTableProps = { rows: readonly TypeView[]; words: OverviewWords };

const FIRST = "ps-card-inline";
const LAST = "pe-card-inline";

export function TypeTable({ rows, words }: TypeTableProps) {
  const { columns, caption } = words.types;
  const head = (
    <>
      <TableHeadCell className={FIRST}>{columns.type}</TableHeadCell>
      <TableHeadCell numeric>{columns.emails}</TableHeadCell>
      <TableHeadCell className={LAST}>{columns.rule}</TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      caption={caption}
      minWidth="card-table"
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <TableRow key={row.type}>
          <TableCell className={FIRST}>
            <TypeLink row={row} />
          </TableCell>
          <TableCell numeric>{row.count}</TableCell>
          <TableCell className={`${LAST} whitespace-normal text-text-muted`}>
            {row.rule}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// F1's Today by type table (F1 §4): the type word, its count and the rule the agent follows, seven rows in F2's order.
