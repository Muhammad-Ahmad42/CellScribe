import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { valueWithUnit } from "../lib/change-proposal-text";
import type { ChangeProposal } from "../schemas/change-proposal-schema";

type Parameter = ChangeProposal["parameters"][number];
type ValueKey = "current" | "proposed" | "rollback_value";

type ParameterChangeTableProps = {
  caption: string;
  parameterHead: string;
  columns: readonly { key: ValueKey; head: string }[];
  rows: readonly Parameter[];
};

export function ParameterChangeTable(props: ParameterChangeTableProps) {
  const { caption, parameterHead, columns, rows } = props;
  const head = [parameterHead, ...columns.map((column) => column.head)];
  return (
    <Table
      framed={false}
      density="compact"
      minWidth="card-table"
      caption={caption}
      head={head.map((name) => (
        <TableHeadCell key={name}>{name}</TableHeadCell>
      ))}
    >
      {rows.map((row) => (
        <TableRow key={row.parameter}>
          <TableCell className="ps-card-inline whitespace-normal">
            {row.parameter}
          </TableCell>
          {columns.map((column) => (
            <TableCell key={column.key}>
              <span className="tabular-nums">
                {valueWithUnit(row[column.key], row.unit)}
              </span>
            </TableCell>
          ))}
        </TableRow>
      ))}
    </Table>
  );
}
// D14's parameter table (D14 §4): the vendor's parameter names with the chosen value columns, each with its unit.
