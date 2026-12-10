import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import type { RouteResult } from "../lib/session-rows";
import type { SessionWords } from "../lib/session-words";
import { SessionValue } from "./session-value";

type SessionRouteResultsProps = {
  rows: readonly RouteResult[];
  words: SessionWords;
};

export function SessionRouteResults({ rows, words }: SessionRouteResultsProps) {
  const { columns } = words.results;
  const dash = words.dash;
  const head = (
    <>
      <TableHeadCell>{columns.test}</TableHeadCell>
      <TableHeadCell>{columns.time}</TableHeadCell>
      <TableHeadCell>{columns.place}</TableHeadCell>
      <TableHeadCell numeric>{columns.result}</TableHeadCell>
    </>
  );
  return (
    <>
      <Table
        framed={false}
        density="compact"
        caption={words.results.captionRoute}
        head={head}
        className="max-tablet:hidden"
      >
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell header className="ps-card-inline">
              {row.test}
            </TableCell>
            <TableCell className="tabular-nums">{row.time}</TableCell>
            <TableCell>
              <SessionValue shown={row.place} dash={dash} />
            </TableCell>
            <TableCell numeric>
              <SessionValue shown={row.result} dash={dash} />
            </TableCell>
          </TableRow>
        ))}
      </Table>
      <ul
        aria-label={words.results.captionRoute}
        className="flex flex-col gap-2 px-4 pb-4 tablet:hidden"
      >
        {rows.map((row) => (
          <li key={row.id}>
            <Card
              tone="flat"
              nested
              className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{row.test}</span>
                <span className="text-secondary text-text-muted tabular-nums">
                  {row.time}
                </span>
              </span>
              <SessionValue shown={row.result} dash={dash} />
              <SessionValue shown={row.place} dash={dash} />
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
// K14's tests along a route (K14 §8): one row per test with its time, place and result, cards on a phone.
