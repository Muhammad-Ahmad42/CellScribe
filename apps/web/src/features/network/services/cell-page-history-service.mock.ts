import { onMockControlsChanged } from "@/lib/mock";
import { getMockControls } from "@/lib/mock/controls";

import type {
  CellEventPage,
  CellEventsQuery,
  CellPageQuery,
  CellSeries,
  CellSeriesQuery,
} from "../lib/cell-page-types";
import { CELL_NR04122 } from "../mocks/cell-page-cells.fixtures";
import { eventsNr04122 } from "../mocks/cell-page-events.fixtures";
import {
  historyEmpty,
  historyNr04122,
} from "../mocks/cell-page-history.fixtures";
import { kpisNr } from "../mocks/cell-page-kpis.fixtures";
import {
  cellFailIf,
  cellPageVariantNow,
  cellRead,
  pageOf,
} from "../mocks/cell-page-mock-read";
import {
  dailyOnlyForm,
  noBaselineForm,
  partialForm,
} from "../mocks/cell-page-series-forms";
import { dailySeries, hourSeries } from "../mocks/cell-page-series.fixtures";
import type { CellPageHistoryService } from "./cell-page-history-service";

const DAY_MS = 86_400_000;
const NO_EVENTS: CellEventPage = { data: [], next_cursor: null };

const daysIn = ({ from, to }: { from: string; to: string }) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

function seriesOf(query: CellSeriesQuery): CellSeries {
  cellFailIf("cellSeriesFails");
  const base =
    query.grain === "hour"
      ? hourSeries(query.kpi, query.from)
      : dailySeries(query.kpi, daysIn(query));
  const variant = cellPageVariantNow();
  const formed =
    variant === "cellNoBaseline"
      ? noBaselineForm(base)
      : variant === "cellDailyOnly"
        ? dailyOnlyForm(base)
        : base;
  return { ...formed, cell_id: query.cellId };
}

function failMore(cursor: string | null | undefined) {
  if (cursor) cellFailIf("cellMoreFails");
}

function issuesOf(cellId: number, { limit, cursor }: CellPageQuery) {
  cellFailIf("cellIssuesFails");
  failMore(cursor);
  if (cellId !== CELL_NR04122) return historyEmpty;
  return pageOf(structuredClone(historyNr04122), limit, cursor);
}

function eventsOf(cellId: number, query: CellEventsQuery): CellEventPage {
  cellFailIf("cellEventsFails");
  failMore(query.cursor);
  if (cellId !== CELL_NR04122) return NO_EVENTS;
  const withChanges = getMockControls().release !== "mvp";
  const inPeriod = eventsNr04122.filter((event) => {
    const day = event.at.slice(0, 10);
    const shown = withChanges || event.kind !== "registered_change";
    return shown && day >= query.from && day <= query.to;
  });
  return pageOf(structuredClone(inPeriod), query.limit, query.cursor);
}

export const cellPageHistoryService: CellPageHistoryService = {
  listKpis: (workspaceId) =>
    cellRead(workspaceId, () => structuredClone(kpisNr)),
  getSeries: (workspaceId, query) =>
    cellRead(workspaceId, () => seriesOf(query), {
      get partial() {
        return partialForm(seriesOf(query));
      },
    }),
  listIssues: (workspaceId, cellId, query) =>
    cellRead(workspaceId, () => issuesOf(cellId, query), {
      empty: historyEmpty,
    }),
  listEvents: (workspaceId, cellId, query) =>
    cellRead(workspaceId, () => eventsOf(cellId, query), { empty: NO_EVENTS }),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock history reads: the KPIs, a series in its variant's form (partial in that scenario), and the issues and events by page.
