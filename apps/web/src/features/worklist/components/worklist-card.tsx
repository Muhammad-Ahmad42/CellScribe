"use client";

import type { MouseEvent } from "react";

import { SelectBox } from "@/components/ui/select-box";
import { SeverityPill } from "@/components/ui/severity-pill";

import { useRowTriage } from "../hooks/use-triage";
import { fillWords } from "../lib/format-figures";
import { rowCell, rowImpact, statusText } from "../lib/worklist-row-text";
import { IssueLink } from "./issue-link";
import { WorklistCause } from "./worklist-cause";
import { WorklistFigure } from "./worklist-figure";
import type { WorklistRowProps } from "./worklist-row";

export function WorklistCard(props: WorklistRowProps) {
  const { workspaceId, row, words, me, selected } = props;
  const { own, shared } = words;
  const triage = useRowTriage(row);
  const name = rowCell(row);
  const click = (event: MouseEvent<HTMLLIElement>) => {
    if ((event.target as HTMLElement).closest("a, button, input")) return;
    if (row.kind === "issue") props.onPreview(row);
    else props.onEpisode(row.id);
  };
  const line = [
    rowImpact(row, shared) ?? shared.dash,
    statusText(triage, me, own.status),
  ].join(" · ");
  return (
    <li
      data-selected={selected}
      data-row-id={row.id}
      onClick={click}
      className="flex cursor-pointer gap-3 border-b border-border px-4 py-3 last:border-b-0 data-[selected=true]:bg-primary-soft"
    >
      <SelectBox
        label={
          row.kind === "issue"
            ? fillWords(own.selectCell, { cell: name })
            : own.selectEpisode
        }
        checked={selected}
        onChange={props.onToggle}
        className="m-0 mt-1 shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          {row.kind === "issue" ? (
            <IssueLink
              workspaceId={workspaceId}
              issueId={row.id}
              className="font-semibold"
            >
              {name}
            </IssueLink>
          ) : (
            <span className="font-semibold">
              {fillWords(own.episodeCard, {
                cells: row.cell_count,
                days: row.days,
              })}
            </span>
          )}
          <SeverityPill
            severity={row.severity}
            words={shared.severity}
            ground
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-secondary">
          <span>{row.kpi.name}</span>
          <WorklistFigure row={row} words={words} />
        </div>
        <WorklistCause row={row} words={words} />
        <span className="text-meta text-text-muted">{line}</span>
      </div>
    </li>
  );
}
// One D2 card on a phone (D2 §10): the cell and severity, KPI and figures, the cause, "{impact} · {status}" and a checkbox at its start.
