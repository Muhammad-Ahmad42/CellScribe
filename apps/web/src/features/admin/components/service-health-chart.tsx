"use client";

import { createElement, type ReactNode } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { TrendChartProps } from "@/components/data-viz/trend-chart";
import { createChunk, useChunk } from "@/lib/chunks";

const chart = createChunk<TrendChartProps>(async () => {
  const { TrendChart } = await import("@/components/data-viz/trend-chart");
  return TrendChart;
});

type ServiceHealthChartProps = {
  chart: TrendChartProps;
  title: string;
  access: PartErrorWords;
  waiting: ReactNode;
};

export function ServiceHealthChart(props: ServiceHealthChartProps) {
  const { title, access, waiting } = props;
  const { view, error, retry } = useChunk(chart);
  if (error) {
    return (
      <PartError title={title} error={error} access={access} onRetry={retry} />
    );
  }
  return view ? createElement(view, props.chart) : waiting;
}
// J21's data-health chart in its own chunk (P147): a block meanwhile, the chart's own error with Retry if the code fails.
