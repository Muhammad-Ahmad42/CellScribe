import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { fillTemplate } from "@/lib/format";

import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { ForecastRow } from "./forecast-row";

type ForecastTableProps = {
  rows: readonly Forecast[];
  chosen: number | null;
  hourly: boolean;
  group: string;
  words: ForecastWords;
  onPick: (row: Forecast) => void;
};

export function ForecastTable(props: ForecastTableProps) {
  const { rows, chosen, hourly, group, words, onPick } = props;
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.cell}</TableHeadCell>
      <TableHeadCell numeric>{columns.weeks}</TableHeadCell>
      <TableHeadCell className="max-wide:hidden">{columns.trend}</TableHeadCell>
      <TableHeadCell numeric>{columns.nowVsLimit}</TableHeadCell>
      <TableHeadCell className="pe-card-inline">
        {columns.nextHour}
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      minWidth="signature-table"
      caption={fillTemplate(words.caption, { group })}
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <ForecastRow
          key={row.cell.id}
          chosen={row.cell.id === chosen}
          {...{ row, hourly, words, onPick }}
        />
      ))}
    </Table>
  );
}
// D8's table (D8 §4): sticky header, 48-high rows sorted by weeks to congestion, scrolling sideways in its frame; hidden on a phone.
