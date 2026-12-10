"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { ChartTable } from "@/components/data-viz/chart-table";
import { SegmentedControl } from "@/components/ui/segmented-control";

import {
  forecastChartData,
  forecastLegend,
  forecastSentence,
  forecastTable,
} from "../lib/forecast-chart";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { ForecastChartSkeleton } from "./forecast-chart-skeleton";
import { ForecastTrendChart } from "./forecast-trend-chart-chunk";

type ForecastTrendViewProps = {
  row: Forecast;
  view: "chart" | "table";
  words: ForecastWords;
  access: PartErrorWords;
  onView: (view: string) => void;
};

export function ForecastTrendView(props: ForecastTrendViewProps) {
  const { row, view, words, access, onView } = props;
  const { card } = words;
  const table = forecastTable(row, words);
  return (
    <div className="flex min-w-0 flex-col gap-card-loose">
      <SegmentedControl
        aria-label={card.view}
        className="self-start"
        options={[
          { value: "chart", label: card.chart },
          { value: "table", label: card.table },
        ]}
        value={view}
        onChange={onView}
      />
      {view === "table" ? (
        <ChartTable table={table} visible />
      ) : (
        <ForecastTrendChart
          title={card.chartError}
          access={access}
          waiting={<ForecastChartSkeleton />}
          chart={{
            label: forecastSentence(row, words),
            data: forecastChartData(row, words),
            legend: forecastLegend(row, words),
            table,
          }}
        />
      )}
    </div>
  );
}
// The trend card's switch and view (D8 §4, §7): "Chart" draws the past, projection and limit; "Table" shows the same points.
