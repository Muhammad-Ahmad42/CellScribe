import type {
  HeatmapPage,
  HeatmapRowData,
  HeatmapSquare,
} from "../schemas/network-health-schema";
import { HEALTH_DAYS, healthCellRows } from "./network-health-cells.fixtures";
import {
  HEALTH_GROUPS,
  HEALTH_NORTH_ID,
  type HealthGroupSeed,
  healthGroupRef,
} from "./network-health-groups.fixtures";

const BELOW = [0, 0.04, 0.08, 0.14];
export const HEALTH_LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";

function groupSquare(seed: HealthGroupSeed, index: number): HeatmapSquare {
  const level = Number(seed.levels[index] ?? 0);
  return {
    day: HEALTH_DAYS[index] ?? "",
    level,
    critical: seed.critical.includes(index),
    gap: null,
    normal_days: null,
    below: Math.round(seed.cells * (BELOW[level] ?? 0)),
    total: seed.cells,
    worst: null,
  };
}

function groupRow(seed: HealthGroupSeed): HeatmapRowData {
  return {
    kind: "group",
    id: seed.id,
    name: seed.name,
    cell_count: seed.cells,
    squares: HEALTH_DAYS.map((_, index) => groupSquare(seed, index)),
  };
}

const base: HeatmapPage = {
  data: HEALTH_GROUPS.map(groupRow),
  next_cursor: null,
  total: HEALTH_GROUPS.length,
  from: "2026-11-04",
  to: "2026-11-17",
  days: HEALTH_DAYS,
  group: null,
  ignored_filters: [],
  partial: null,
  stale: null,
};

const gap = (
  square: HeatmapSquare,
  reason: "no_data" | "outage" | "no_normal_yet",
  normalDays: HeatmapSquare["normal_days"] = null,
): HeatmapSquare => ({
  ...square,
  level: null,
  critical: false,
  gap: reason,
  normal_days: normalDays,
  below: null,
  total: null,
});

function withGaps(row: HeatmapRowData): HeatmapRowData {
  const squares = row.squares.map((square, index) => {
    if (row.name === "South" && index === 4) return gap(square, "no_data");
    if (row.name === "Airport" && index === 9) return gap(square, "outage");
    if (row.name === "Coastal" && index < 5) {
      return gap(square, "no_normal_yet", { have: 9, needed: 28 });
    }
    return square;
  });
  return { ...row, squares };
}

export const heatmapFixtures = {
  heatmapGroups14d: base,
  heatmapEmpty: {
    ...base,
    data: [],
    total: 0,
    from: null,
    to: null,
    days: [],
  } satisfies HeatmapPage,
  heatmapPartial: {
    ...base,
    partial: {
      files_loaded: 3,
      files_expected: 4,
      load_id: HEALTH_LOAD_ID,
      missing: ["Alarm data"],
    },
  } satisfies HeatmapPage,
  heatmapStale: {
    ...base,
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  } satisfies HeatmapPage,
  heatmapNoBaseline: {
    ...base,
    data: base.data.map(withGaps),
  } satisfies HeatmapPage,
  heatmapNorthCells: {
    ...base,
    data: healthCellRows(60),
    total: 60,
    group: healthGroupRef(HEALTH_NORTH_ID),
  } satisfies HeatmapPage,
};
// Mock only: D6's heatmap pages (D6 §6): D1's six groups by day, empty, partial, stale, with gaps, and North's 60 cells.
