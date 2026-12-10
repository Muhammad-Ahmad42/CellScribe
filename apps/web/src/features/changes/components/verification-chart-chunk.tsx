"use client";

import { createElement } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { TrendChartProps } from "@/components/data-viz/trend-chart";
import { createChunk, useChunk } from "@/lib/chunks";

import { VerificationChartSkeleton } from "./verification-chart-skeleton";

const chart = createChunk<TrendChartProps>(async () => {
  const { TrendChart } = await import("@/components/data-viz/trend-chart");
  return TrendChart;
});

type VerificationChartProps = {
  chart: TrendChartProps;
  title: string;
  access: PartErrorWords;
};

export function VerificationChart(props: VerificationChartProps) {
  const { title, access } = props;
  const { view, error, retry } = useChunk(chart);
  if (error) {
    return (
      <PartError title={title} error={error} access={access} onRetry={retry} />
    );
  }
  if (!view) return <VerificationChartSkeleton />;
  return createElement(view, props.chart);
}
// D10's chart in its own chunk (P147): a block the chart's height meanwhile, and its own error with Retry if the code fails.
