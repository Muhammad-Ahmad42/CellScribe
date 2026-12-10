import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { formatShortDay } from "@/lib/format";

import { captionOf } from "../lib/operations-trend";
import type { OperationsWords } from "../lib/operations-words";
import type { DayScore } from "../schemas/operations-schema";
import { ManagerOverviewFigure } from "./manager-overview-figure";

type HealthTableProps = {
  days: readonly DayScore[];
  words: OperationsWords;
};

export function OperationsHealthTable({ days, words }: HealthTableProps) {
  const caption = captionOf(days, words);
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">
        {words.health.day}
      </TableHeadCell>
      <TableHeadCell numeric className="pe-card-inline">
        {words.health.score}
      </TableHeadCell>
    </>
  );
  return (
    <Table framed={false} caption={caption} head={head} minWidth="card-table">
      {days.map((each) => (
        <TableRow key={each.day}>
          <TableCell header className="ps-card-inline">
            {formatShortDay(each.day)}
          </TableCell>
          <TableCell numeric className="pe-card-inline">
            <ManagerOverviewFigure
              text={each.score === null ? null : String(each.score)}
              reason={
                each.missing_reason ?? {
                  code: "not_scored_yet",
                  text: words.health.gap,
                }
              }
              dash={words.dash}
            />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// H3's data-health table view (H3 §4, §8): one row a day with its score, or a dash with the reason in a tooltip.
