"use client";

import type { MouseEvent } from "react";

import { RankBadge } from "@/components/ui/rank-badge";
import { SeverityPill } from "@/components/ui/severity-pill";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { TableSelectCell } from "@/components/ui/table-select-cell";

import { fillWords } from "../lib/format-figures";
import type { WorklistRow as Row } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { rowCell, rowImpact } from "../lib/worklist-row-text";
import { MissingFigure } from "./missing-figure";
import { WorklistCause } from "./worklist-cause";
import { WorklistCellName } from "./worklist-cell-name";
import { WorklistFigure } from "./worklist-figure";
import { WorklistStatus } from "./worklist-status";
import { WorklistTrend } from "./worklist-trend";

export type WorklistRowProps = {
  workspaceId: string;
  row: Row;
  words: WorklistPageWords;
  me: string | null;
  selected: boolean;
  tabIndex: number;
  onToggle: () => void;
  onFocus: () => void;
  onPreview: (row: Row) => void;
  onEpisode: (episodeId: string) => void;
};

export function WorklistRow(props: WorklistRowProps) {
  const { row, words, selected } = props;
  const { own, shared } = words;
  const select =
    row.kind === "issue"
      ? fillWords(own.selectCell, { cell: rowCell(row) })
      : own.selectEpisode;
  const impact = rowImpact(row, shared);
  const click = (event: MouseEvent<HTMLTableRowElement>) => {
    const control = (event.target as HTMLElement).closest("a, button, input");
    if (!control) props.onPreview(row);
  };
  return (
    <TableRow
      selected={selected}
      data-row-id={row.id}
      tabIndex={props.tabIndex}
      onFocus={(event) =>
        event.target === event.currentTarget && props.onFocus()
      }
      onClick={click}
      className="cursor-pointer outline-none focus-visible:focus-ring focus-visible:-outline-offset-(--focus-ring-width)"
    >
      <TableSelectCell
        label={select}
        checked={selected}
        onChange={props.onToggle}
      />
      <TableCell className="w-rank-column">
        <RankBadge
          rank={row.rank}
          aria-label={fillWords(own.rankName, { rank: row.rank })}
        />
      </TableCell>
      <TableCell>
        <WorklistCellName {...props} />
      </TableCell>
      <TableCell className="min-w-kpi-name-min whitespace-normal">
        {row.kpi.name}
      </TableCell>
      <TableCell numeric>
        <WorklistFigure row={row} words={words} />
      </TableCell>
      <TableCell className="@max-trend-column:hidden">
        <WorklistTrend row={row} />
      </TableCell>
      <TableCell>
        <WorklistCause row={row} words={words} />
      </TableCell>
      <TableCell numeric>
        {impact ?? (
          <MissingFigure
            reason={row.missing_reason?.text ?? null}
            words={shared}
          />
        )}
      </TableCell>
      <TableCell>
        <SeverityPill severity={row.severity} words={shared.severity} ground />
      </TableCell>
      <TableCell className="whitespace-normal">
        <WorklistStatus row={row} me={props.me} words={words} />
      </TableCell>
    </TableRow>
  );
}
// One D2 row (D2 §4, §12): select, rank, cell or episode, KPI, figures, trend, cause, impact, severity and status; a click previews it.
