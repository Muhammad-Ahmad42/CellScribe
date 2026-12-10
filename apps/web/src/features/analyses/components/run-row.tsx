import Link from "next/link";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { RowView } from "../lib/run-list-view";
import type { RunsWords } from "../lib/runs-words";
import { FilesFigure } from "./files-figure";
import { IssuesFigure } from "./issues-figure";
import { RunFigure } from "./run-figure";
import { RunStatePill } from "./run-state-pill";

type RunRowProps = { row: RowView; words: RunsWords };

export function RunRow({ row, words }: RunRowProps) {
  const { state } = row;
  return (
    <TableRow>
      <TableCell className="ps-card-inline">
        <span className="flex flex-col">
          <Link
            href={row.href}
            className="rounded-sm font-medium text-primary-text focus-visible:focus-ring"
          >
            {row.label}
          </Link>
          <span className="text-meta text-text-muted">{row.scope}</span>
        </span>
      </TableCell>
      <TableCell>
        <span className="flex flex-col">
          <span>{row.trigger}</span>
          <span className="text-meta text-text-muted tabular-nums">
            {row.time}
          </span>
        </span>
      </TableCell>
      <TableCell numeric>
        <FilesFigure files={row.files} />
      </TableCell>
      <TableCell numeric>
        <RunFigure figure={row.health} dash={words.dash} />
      </TableCell>
      <TableCell numeric>
        <IssuesFigure row={row} words={words} />
      </TableCell>
      <TableCell>
        <RunStatePill look={state} word={state.word} tip={state.tip} />
      </TableCell>
    </TableRow>
  );
}
// One run's row in E1's table (E1 §4): the label as the link with its scope, how and when it started, the figures and the state pill.
