"use client";

import { ChartTable } from "@/components/data-viz/chart-table";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";

import { useEpisodeQuery } from "../hooks/use-episode-query";
import { useEpisodeSeries } from "../hooks/use-episode-series";
import {
  episodeTrendData,
  episodeTrendSentence,
  episodeTrendTable,
} from "../lib/episode-trend";
import type { EpisodeDetail } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";
import { fillWords } from "../lib/format-figures";
import { EpisodeHeadline } from "./episode-headline";
import { EpisodeTrendHead } from "./episode-trend-head";
import { IssueTrendChart } from "./issue-trend-chart-chunk";
import { TrendSkeleton } from "./trend-skeleton";

type EpisodeTrendCardProps = {
  workspaceId: string;
  episode: EpisodeDetail;
  words: EpisodeWords;
  announce: (line: string) => void;
};

export function EpisodeTrendCard(props: EpisodeTrendCardProps) {
  const { workspaceId, episode, words, announce } = props;
  const { own } = words;
  const query = useEpisodeQuery(episode.kpis);
  const { resource, retry } = useEpisodeSeries(
    workspaceId,
    episode.id,
    query.kpi,
  );
  const series = resource.data;
  const name = episode.kpis.find((kpi) => kpi.code === query.chosen)?.name;
  const legend = {
    line: fillWords(own.legendLine, { kpi: name ?? "" }),
    band: own.legendBand,
    episode: own.legendEpisode,
  };
  const chooseKpi = (code: string) => {
    query.chooseKpi(code);
    const next = episode.kpis.find((kpi) => kpi.code === code)?.name ?? code;
    announce(fillWords(own.showingKpi, { kpi: next }));
  };
  const table = series
    ? episodeTrendTable(series, own, words.shared.noValue)
    : null;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={own.whatHappened}>
        <EpisodeTrendHead
          kpis={episode.kpis}
          chosen={query.chosen}
          table={query.table}
          own={own}
          onKpi={chooseKpi}
          onView={query.chooseView}
        />
        {series ? <EpisodeHeadline series={series} own={own} /> : null}
        {resource.status === "error" ? (
          <PartError
            title={own.trendError}
            error={resource.error}
            access={words.states}
            onRetry={retry}
          />
        ) : !series || !table ? (
          <TrendSkeleton legend={legend} />
        ) : query.table ? (
          <ChartTable table={table} visible />
        ) : (
          <IssueTrendChart
            title={own.trendError}
            access={words.states}
            waiting={<TrendSkeleton legend={legend} />}
            chart={{
              label: episodeTrendSentence(series, own),
              data: episodeTrendData(series, episode, own),
              legend,
              table,
            }}
          />
        )}
      </section>
    </Card>
  );
}
// D3's What happened (D3 §4): the KPI and view in the address, the headline across the cells, the chart or its table, with its own error.
