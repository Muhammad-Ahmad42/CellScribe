"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import { useCellKpiSeries } from "../hooks/use-cell-kpi-series";
import type { CellPageQueryState } from "../hooks/use-cell-page-query";
import { fill } from "../lib/cell-page-figures";
import type { CellDetail, CellPeriod } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageChartSkeleton } from "./cell-page-chart-skeleton";
import { CellPageKpiBody } from "./cell-page-kpi-body";
import { CellPageKpiControls } from "./cell-page-kpi-controls";

type CellPageKpiCardProps = {
  workspaceId: string;
  cell: CellDetail;
  query: CellPageQueryState;
  words: CellPageWords;
  access: PartErrorWords;
  announce: (line: string) => void;
};

export function CellPageKpiCard(props: CellPageKpiCardProps) {
  const { workspaceId, cell, query, words, access } = props;
  const { list, kpi, series, failed } = useCellKpiSeries(
    workspaceId,
    cell,
    query,
  );
  const hourly = cell.granularity === "hourly";
  const view = query.view === "hour" && !hourly ? "day" : query.view;
  const periods = {
    "14": words.kpi.days14,
    "28": words.kpi.days28,
    "90": words.kpi.days90,
  };
  const tell = (name: string, period: CellPeriod) =>
    props.announce(
      fill(words.kpi.announce, { kpi: name, period: periods[period] }),
    );
  const title = fill(words.kpi.title, { kpi: kpi?.name ?? words.dash });
  const controls = kpi ? (
    <CellPageKpiControls
      {...{ kpis: list, period: query.period, view, hourly }}
      kpi={kpi.code}
      words={words.kpi}
      onKpi={(code) => {
        query.setKpi(code);
        tell(
          list.find((each) => each.code === code)?.name ?? code,
          query.period,
        );
      }}
      onPeriod={(period) => {
        query.setPeriod(period);
        tell(kpi.name, period);
      }}
      onView={query.setView}
    />
  ) : null;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={title}>
        <CardHead
          title={title}
          className="flex-wrap max-tablet:flex-col max-tablet:items-start"
        >
          {controls}
        </CardHead>
        {failed ? (
          <PartError
            title={words.kpi.error}
            error={failed.resource.error}
            access={access}
            onRetry={failed.retry}
          />
        ) : kpi && series.resource.data ? (
          <CellPageKpiBody
            {...{ workspaceId, cell, kpi, view, words, access }}
            series={series.resource.data}
            day={query.day}
            onDay={query.setDay}
          />
        ) : (
          <CellPageChartSkeleton />
        )}
      </section>
    </Card>
  );
}
// D5's KPIs and baseline (D5 §4): the KPI against its normal over the period, by day, by hour or as a table, from the address.
