"use client";

import { useId } from "react";

import { CardHead } from "@/components/ui/card-head";
import { Select } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";

import type { EpisodeKpi } from "../lib/episode-types";
import type { EpisodeOwnWords } from "../lib/episode-words";

type EpisodeTrendHeadProps = {
  kpis: readonly EpisodeKpi[];
  chosen: string;
  table: boolean;
  own: EpisodeOwnWords;
  onKpi: (code: string) => void;
  onView: (view: string) => void;
};

export function EpisodeTrendHead(props: EpisodeTrendHeadProps) {
  const { kpis, chosen, table, own } = props;
  const label = useId();
  return (
    <CardHead
      title={own.whatHappened}
      className="flex-wrap max-tablet:flex-col max-tablet:items-start"
    >
      <div className="flex flex-wrap items-center gap-3 max-tablet:w-full max-tablet:flex-col max-tablet:items-stretch">
        {kpis.length > 1 ? (
          <span className="flex items-center gap-2">
            <label htmlFor={label} className="text-secondary text-text-muted">
              {own.kpiLabel}
            </label>
            <Select
              id={label}
              className="min-w-0 grow"
              options={kpis.map((kpi) => ({
                value: kpi.code,
                label: kpi.name,
              }))}
              value={chosen}
              onValueChange={props.onKpi}
            />
          </span>
        ) : null}
        <SegmentedControl
          aria-label={own.view}
          className="self-start"
          options={[
            { value: "chart", label: own.chart },
            { value: "table", label: own.table },
          ]}
          value={table ? "table" : "chart"}
          onChange={props.onView}
        />
      </div>
    </CardHead>
  );
}
// D3's chart head (D3 §4, §10): the card title, the "KPI" select when the episode has more than one, and the Chart and Table switch.
