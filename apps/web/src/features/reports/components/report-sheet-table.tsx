import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";
import { mergeClasses } from "@/lib/styling/variants";

import type { PreviewWords } from "../lib/report-preview-words";
import type {
  ReportSheetColumn,
  ReportSheetRow,
} from "../schemas/report-sheet-schema";
import { ReportSheetHead } from "./report-sheet-head";
import { ReportSheetCell } from "./report-sheet-cell";

type ReportSheetTableProps = {
  workspaceId: string;
  title: string;
  wide: boolean;
  columns: ReportSheetColumn[];
  rows: ReportSheetRow[];
  words: PreviewWords;
};

const FIRST = "ps-card-inline";

export function ReportSheetTable(props: ReportSheetTableProps) {
  const { workspaceId, title, wide, columns, rows, words } = props;
  const head = columns.map((column, index) => (
    <ReportSheetHead
      key={column.key}
      column={column}
      first={index === 0}
      rank={words.cells.rank}
    />
  ));
  return (
    <Table
      framed={false}
      stickyHead
      minWidth={wide ? "issues-table" : "card-table"}
      aria-label={fillTemplate(words.sheets.region, { sheet: title })}
      head={head}
    >
      {rows.map((row) => (
        <TableRow key={row.id}>
          {columns.map((column, index) => {
            const cell = row.cells[column.key];
            return (
              <TableCell
                key={column.key}
                numeric={column.align === "end"}
                className={mergeClasses(
                  index === 0 && FIRST,
                  index > 0 &&
                    cell?.type === "text" &&
                    "min-w-kpi-name-min whitespace-normal",
                )}
              >
                {cell ? (
                  <ReportSheetCell
                    workspaceId={workspaceId}
                    row={row}
                    cell={cell}
                    words={words.cells}
                  />
                ) : (
                  words.cells.dash
                )}
              </TableCell>
            );
          })}
        </TableRow>
      ))}
    </Table>
  );
}
// A sheet's table (G2 §4.1, §12): the API's columns and rows, a sticky header, the first cell padded, scrolling sideways inside its frame.
