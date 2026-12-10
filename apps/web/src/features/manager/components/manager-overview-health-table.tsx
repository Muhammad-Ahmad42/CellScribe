import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate, formatFigure, formatShortDay } from "@/lib/format";

import { countText } from "../lib/manager-overview-figures";
import type { ManagerOverviewWords } from "../lib/manager-overview-words";
import type { ManagerOverview } from "../schemas/manager-overview-schema";

type HealthTableProps = {
  overview: ManagerOverview;
  words: ManagerOverviewWords;
};

type Column = {
  label: string;
  values: readonly (number | null)[];
  unit?: string;
};

function columnsOf(overview: ManagerOverview, words: ManagerOverviewWords) {
  const { availability, issues, impact } = overview;
  const columns: Column[] = [
    {
      label: words.cards.availability,
      values: availability.value?.trend ?? [],
      unit: availability.value?.kpi.unit,
    },
    { label: words.cards.critical, values: issues.value?.trend_critical ?? [] },
    { label: words.cards.major, values: issues.value?.trend_major ?? [] },
    { label: words.cards.users, values: impact.value?.users.trend ?? [] },
    { label: words.cards.attempts, values: impact.value?.attempts.trend ?? [] },
  ];
  return columns;
}

function cellText(column: Column, index: number, dash: string) {
  const value = column.values[index] ?? null;
  if (value === null) return dash;
  return column.unit
    ? formatFigure(value, column.unit, 1)
    : (countText(value) ?? dash);
}

export function ManagerOverviewHealthTable({
  overview,
  words,
}: HealthTableProps) {
  const { days } = overview;
  const columns = columnsOf(overview, words);
  const caption = fillTemplate(words.table.caption, {
    from: formatShortDay(days[0] ?? ""),
    to: formatShortDay(days[days.length - 1] ?? ""),
  });
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">
        {words.table.day}
      </TableHeadCell>
      {columns.map((column) => (
        <TableHeadCell key={column.label} numeric>
          {column.label}
        </TableHeadCell>
      ))}
    </>
  );
  return (
    <Table caption={caption} head={head} minWidth="card-table">
      {days.map((day, index) => (
        <TableRow key={day}>
          <TableCell header className="ps-card-inline">
            {formatShortDay(day)}
          </TableCell>
          {columns.map((column) => (
            <TableCell key={column.label} numeric>
              {cellText(column, index, words.dash)}
            </TableCell>
          ))}
        </TableRow>
      ))}
    </Table>
  );
}
// H1's table view (H1 §4, §12): one row per day of the window, one column per health figure, in a frame that scrolls sideways.
