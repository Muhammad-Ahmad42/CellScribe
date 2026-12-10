import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

export type ChartTableData = {
  caption: string;
  columns: string[];
  rows: { label: string; cells: string[] }[];
};

type ChartTableProps = { table: ChartTableData; visible?: boolean };

export function ChartTable({ table, visible }: ChartTableProps) {
  const head = table.columns.map((column) => (
    <TableHeadCell key={column}>{column}</TableHeadCell>
  ));
  return (
    <Table
      framed={Boolean(visible)}
      scroll={Boolean(visible)}
      className={visible ? undefined : "sr-only"}
      caption={table.caption}
      head={head}
    >
      {table.rows.map(({ label, cells }) => (
        <TableRow key={label}>
          <TableCell header>{label}</TableCell>
          {cells.map((cell, index) => (
            <TableCell key={index}>{cell}</TableCell>
          ))}
        </TableRow>
      ))}
    </Table>
  );
}
// A chart's table view (06 §10): every value in words, row headers first, hidden for screen readers or shown in a panel.
