"use client";

import { createElement } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { TrendChartProps } from "@/components/data-viz/trend-chart";
import { createChunk, useChunk } from "@/lib/chunks";

import { CellPageChartSkeleton } from "./cell-page-chart-skeleton";

const chart = createChunk<TrendChartProps>(async () => {
  const { TrendChart } = await import("@/components/data-viz/trend-chart");
  return TrendChart;
});

type CellPageChartProps = {
  chart: TrendChartProps;
  title: string;
  access: PartErrorWords;
};

export function CellPageChart(props: CellPageChartProps) {
  const { title, access } = props;
  const { view, error, retry } = useChunk(chart);
  if (error) {
    return (
      <PartError title={title} error={error} access={access} onRetry={retry} />
    );
  }
  return view ? createElement(view, props.chart) : <CellPageChartSkeleton />;
}
// D5's charts in their own chunk (P147): the chart's skeleton meanwhile, and its own error with Retry if the code fails.
