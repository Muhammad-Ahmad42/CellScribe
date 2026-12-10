"use client";

import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useFlag } from "@/lib/session";

import { useCellSeries } from "../hooks/use-cell-series";
import { dayText, fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import { trendData } from "../lib/trend-data";
import { trendSentence, trendTable } from "../lib/trend-words";
import type { Issue } from "../lib/worklist-types";
import { IssueHeadline } from "./issue-headline";
import { IssueTrendChart } from "./issue-trend-chart-chunk";
import { TrendSkeleton } from "./trend-skeleton";

type IssueTrendCardProps = {
  workspaceId: string;
  issue: Issue;
  grain: "day" | "hour";
  onGrain: (grain: "day" | "hour") => void;
  words: IssueWords;
};

function bandLegend(issue: Issue, own: IssueWords["own"]): string {
  const days = issue.baseline_window_days ?? 0;
  return days % 7 === 0
    ? fillWords(own.bandWeeks, { count: days / 7 })
    : fillWords(own.bandDays, { count: days });
}

function episodeLegend(issue: Issue, own: IssueWords["own"]) {
  if (!issue.episode) return undefined;
  return issue.episode.network_wide ? own.episodeWide : own.episodeOwn;
}

export function IssueTrendCard({
  workspaceId,
  issue,
  grain,
  onGrain,
  words,
}: IssueTrendCardProps) {
  const { own } = words;
  const hourly = useFlag("hourly_data");
  const { resource, retry } = useCellSeries(workspaceId, issue, grain);
  const series = resource.data;
  const legend = {
    line: issue.kpi.name,
    band: bandLegend(issue, own),
    episode: episodeLegend(issue, own),
  };
  const period = hourly ? (
    <SegmentedControl
      aria-label={own.period}
      options={[
        { value: "day", label: own.days14 },
        {
          value: "hour",
          label: fillWords(own.byHour, { day: dayText(issue.day) }),
        },
      ]}
      value={grain}
      onChange={(value) => onGrain(value === "hour" ? "hour" : "day")}
    />
  ) : null;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={own.whatHappened}>
        <CardHead title={own.whatHappened} className="flex-wrap">
          {period}
        </CardHead>
        <IssueHeadline issue={issue} own={own} />
        {resource.status === "error" ? (
          <PartError
            title={own.trendError}
            error={resource.error}
            access={words.states}
            onRetry={retry}
          />
        ) : series ? (
          <IssueTrendChart
            title={own.trendError}
            access={words.states}
            waiting={<TrendSkeleton legend={legend} />}
            chart={{
              label: trendSentence(series, issue, own),
              data: trendData(series, issue, own),
              legend,
              table: trendTable(series, issue, own),
            }}
          />
        ) : (
          <TrendSkeleton legend={legend} />
        )}
      </section>
    </Card>
  );
}
// D4's What happened (D4 §4.1): the headline against the cell's normal and the trend chart, by day or by hour (V1), with its own states.
