"use client";

import { useReducedMotion } from "motion/react";
import { createElement, type ReactNode } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { TrendChartProps } from "@/components/data-viz/trend-chart";
import { createChunk, useChunk } from "@/lib/chunks";

const chart = createChunk<TrendChartProps>(async () => {
  const { TrendChart } = await import("@/components/data-viz/trend-chart");
  return TrendChart;
});

type ForecastTrendChartProps = {
  chart: TrendChartProps;
  title: string;
  access: PartErrorWords;
  waiting: ReactNode;
};

export function ForecastTrendChart(props: ForecastTrendChartProps) {
  const { title, access, waiting } = props;
  const reduced = useReducedMotion();
  const { view, error, retry } = useChunk(chart);
  if (error) {
    return (
      <PartError title={title} error={error} access={access} onRetry={retry} />
    );
  }
  if (!view) return waiting;
  const reveal = reduced ? undefined : "[&>svg]:line-reveal";
  return createElement(view, { ...props.chart, className: reveal });
}
// D8's trend chart in its own chunk (P147): its skeleton meanwhile, one line reveal on first draw unless motion is reduced.
