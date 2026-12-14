"use client";

import { Card } from "@/components/ui/card";
import { SeverityPill } from "@/components/ui/severity-pill";

import { cellImpact } from "../lib/episode-lines";
import type { EpisodeCell } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";
import { fillWords } from "../lib/format-figures";
import type { WithheldAction } from "../lib/worklist-types";
import { EpisodeCellName } from "./episode-cell-name";
import { NowVsNormal } from "./now-vs-normal";

type EpisodeCellCardProps = {
  workspaceId: string;
  cell: EpisodeCell;
  withheld: WithheldAction | null;
  words: EpisodeWords;
};

export function EpisodeCellCard(props: EpisodeCellCardProps) {
  const { workspaceId, cell, withheld, words } = props;
  const { own, shared } = words;
  return (
    <Card
      asChild
      tone="flat"
      nested
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <li>
        <span className="flex items-center justify-between gap-2">
          <EpisodeCellName
            workspaceId={workspaceId}
            cell={cell.cell}
            withheld={withheld}
          />
          <SeverityPill severity={cell.severity} words={shared.severity} />
        </span>
        <span className="flex justify-between gap-2 text-secondary tabular-nums">
          <span>{cell.kpi.name}</span>
          <span>
            <NowVsNormal
              value={cell.value}
              normal={cell.normal}
              unit={cell.kpi.unit}
              missingReason={cell.missing_reason?.text ?? null}
              words={shared}
            />
          </span>
        </span>
        <span className="text-meta text-text-muted tabular-nums">
          {cell.cell.site === null
            ? cellImpact(cell, shared)
            : fillWords(own.cardSite, {
                site: cell.cell.site,
                impact: cellImpact(cell, shared),
              })}
        </span>
      </li>
    </Card>
  );
}
// A D3 cell on a phone (D3 §10): its name with severity, the KPI and "51.5% vs 74.5%", then its site and impact in Mist.
