"use client";

import type { ReactNode } from "react";

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { SeverityPill } from "@/components/ui/severity-pill";

import { cellImpact } from "../lib/episode-lines";
import type { EpisodeCell } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";
import type { WithheldAction } from "../lib/worklist-types";
import { EpisodeCellName } from "./episode-cell-name";
import { NowVsNormal } from "./now-vs-normal";

type EpisodeCellsTableProps = {
  workspaceId: string;
  caption: string;
  cells: EpisodeCell[];
  withheld: WithheldAction | null;
  words: EpisodeWords;
  tail?: ReactNode;
};

export function EpisodeCellsTable(props: EpisodeCellsTableProps) {
  const { workspaceId, cells, withheld, words } = props;
  const { own, shared } = words;
  const head = [own.cell, own.site, own.kpi].map((name) => (
    <TableHeadCell key={name}>{name}</TableHeadCell>
  ));
  return (
    <Table
      framed={false}
      stickyHead
      minWidth="signature-table"
      className="[&_td+td]:px-2 [&_th+th]:px-2"
      caption={props.caption}
      head={
        <>
          {head}
          <TableHeadCell numeric>{own.nowVsNormal}</TableHeadCell>
          <TableHeadCell numeric>{own.impact}</TableHeadCell>
          <TableHeadCell>{own.severity}</TableHeadCell>
        </>
      }
    >
      {cells.map((cell) => (
        <TableRow key={cell.issue_id}>
          <TableCell className="ps-card-inline">
            <EpisodeCellName
              workspaceId={workspaceId}
              cell={cell.cell}
              withheld={withheld}
            />
          </TableCell>
          <TableCell className="tabular-nums">{cell.cell.site}</TableCell>
          <TableCell className="min-w-kpi-name-min whitespace-normal">
            {cell.kpi.name}
          </TableCell>
          <TableCell numeric className="whitespace-normal">
            <NowVsNormal
              value={cell.value}
              normal={cell.normal}
              unit={cell.kpi.unit}
              missingReason={cell.missing_reason?.text ?? null}
              words={shared}
            />
          </TableCell>
          <TableCell numeric>{cellImpact(cell, shared)}</TableCell>
          <TableCell>
            <SeverityPill severity={cell.severity} words={shared.severity} />
          </TableCell>
        </TableRow>
      ))}
      {props.tail}
    </Table>
  );
}
// D3's cells table (D3 §4): cell, site, KPI, now vs normal, impact and severity, ranked by impact, the cell's name opening D5.
