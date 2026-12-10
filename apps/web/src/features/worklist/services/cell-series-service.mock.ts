import { onMockControlsChanged } from "@/lib/mock";

import type { CellSeries, IssueRow, SeriesQuery } from "../lib/worklist-types";
import { rowByCell } from "../mocks/derived-issue";
import { issuesFixtures } from "../mocks/issues.fixtures";
import { failIf, failWith, read } from "../mocks/mock-reads";
import { seriesFixtures } from "../mocks/series-episodes.fixtures";
import { worklistProblems } from "../mocks/worklist-problems";
import type { CellSeriesService } from "./cell-series-service";

const { nr04122Daily: daily, nr04122Hourly: hourly } = seriesFixtures;

const SHORT: CellSeries = {
  ...daily,
  kpi_code: "call_drop_rate",
  points: daily.points.map((point, index) => ({
    ...point,
    value: index < 11 ? null : ([0.7, 1.4, 1.9][index - 11] ?? null),
    low: 0.4,
    high: 0.8,
  })),
};

function ofRow(row: IssueRow): CellSeries {
  const { values, band } = row.trend;
  return {
    ...daily,
    unit: row.unit,
    points: daily.points.map((point, index) => ({
      ...point,
      value: values[index] ?? null,
      low: band?.low ?? null,
      high: band?.high ?? null,
    })),
  };
}

function chosen({ cellId, grain }: SeriesQuery): CellSeries {
  if (cellId === issuesFixtures.nr04122.cell.id) {
    return grain === "hour" ? hourly : daily;
  }
  if (cellId === issuesFixtures.notEnoughData.cell.id) return SHORT;
  const row = rowByCell(cellId);
  return row ? ofRow(row) : failWith(worklistProblems.notFound);
}

function series(query: SeriesQuery): CellSeries {
  failIf("trendFails");
  const found = chosen(query);
  return structuredClone({
    ...found,
    cell_id: query.cellId,
    kpi_code: query.kpi,
    grain: query.grain,
  });
}

export const cellSeriesService: CellSeriesService = {
  getSeries: (workspaceId, query) =>
    read(workspaceId, () => series(query), { empty: SHORT }),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock cell series: NR_0412_2 by day or by hour, NR_0107_2's three days, a row's own 14 days, or 404 for another cell.
