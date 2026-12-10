"use client";

import { createElement } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { TrendChartProps } from "@/components/data-viz/trend-chart";
import { createChunk, useChunk } from "@/lib/chunks";

import { OperationsChartSkeleton } from "./operations-chart-skeleton";

const chart = createChunk<TrendChartProps>(async () => {
  const { TrendChart } = await import("@/components/data-viz/trend-chart");
  return TrendChart;
});

type HealthChartProps = {
  chart: TrendChartProps;
  title: string;
  access: PartErrorWords;
};

export function OperationsHealthChart(props: HealthChartProps) {
  const { title, access } = props;
  const { view, error, retry } = useChunk(chart);
  if (error) {
    return (
      <PartError title={title} error={error} access={access} onRetry={retry} />
    );
  }
  return view ? createElement(view, props.chart) : <OperationsChartSkeleton />;
}
// H3's data-health chart in its own chunk (P147, B64): its block meanwhile, the chart's own error with Retry if the code fails.
