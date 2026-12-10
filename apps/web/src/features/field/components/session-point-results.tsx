import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";

import type { PointResults } from "../lib/session-rows";
import type { SessionWords } from "../lib/session-words";
import { SessionPickButton } from "./session-pick-button";
import { SessionValue } from "./session-value";

type SessionPointResultsProps = {
  rows: readonly PointResults[];
  words: SessionWords;
  selectedId: string | null;
  onPick: (id: string) => void;
};

const TESTS = ["download", "upload", "latency"] as const;

export function SessionPointResults(props: SessionPointResultsProps) {
  const { rows, words, selectedId, onPick } = props;
  const { columns } = words.results;
  const dash = words.dash;
  const head = (
    <>
      <TableHeadCell>{columns.point}</TableHeadCell>
      {TESTS.map((test) => (
        <TableHeadCell key={test} numeric>
          {columns[test]}
        </TableHeadCell>
      ))}
      <TableHeadCell numeric>{columns.jitter}</TableHeadCell>
      <TableHeadCell numeric>{columns.web}</TableHeadCell>
    </>
  );
  const pick = (row: PointResults) => (
    <SessionPickButton
      label={fillTemplate(words.places.point, { n: row.number })}
      onPick={() => onPick(row.id)}
    />
  );
  return (
    <>
      <Table
        framed={false}
        density="compact"
        caption={words.results.caption}
        head={head}
        className="max-tablet:hidden"
      >
        {rows.map((row) => (
          <TableRow key={row.id} selected={row.id === selectedId}>
            <TableCell header className="ps-card-inline">
              {pick(row)}
            </TableCell>
            {TESTS.map((test) => (
              <TableCell key={test} numeric>
                <SessionValue shown={row.tests[test]} dash={dash} />
              </TableCell>
            ))}
            <TableCell numeric>
              <SessionValue shown={row.jitter} dash={dash} />
            </TableCell>
            <TableCell numeric>
              <SessionValue shown={row.tests.web} dash={dash} />
            </TableCell>
          </TableRow>
        ))}
      </Table>
      <ul
        aria-label={words.results.caption}
        className="flex flex-col gap-2 px-4 pb-4 tablet:hidden"
      >
        {rows.map((row) => (
          <li key={row.id}>
            <Card
              tone="flat"
              nested
              aria-current={row.id === selectedId || undefined}
              className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
            >
              <span className="flex flex-wrap items-center gap-2">
                {pick(row)}
                <span className="text-secondary text-text-muted tabular-nums">
                  {row.time}
                </span>
              </span>
              <span className="flex flex-wrap gap-x-3 text-secondary">
                {TESTS.map((test) => (
                  <span key={test}>
                    {columns[test]}{" "}
                    <SessionValue shown={row.tests[test]} dash={dash} />
                  </span>
                ))}
              </span>
              <span className="text-secondary text-text-muted">
                {fillTemplate(words.results.cardServing, {
                  cell: row.serving,
                  rsrp: row.rsrp,
                })}
              </span>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
// K14's results by point (K14 §8): download, upload, latency, jitter and web page load per point, cards on a phone.
