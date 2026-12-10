import type { CellSeries, CellSeriesPoint } from "../lib/cell-page-types";
import { AS_OF, CELL_NR04122 } from "./cell-page-cells.fixtures";
import { KPI_NORMALS, unitOf } from "./cell-page-kpis.fixtures";
import { daysTo, round1, seeded } from "./cell-page-seed";

const PSCELL_14 = [
  74.1, 75.0, 74.6, 73.9, 75.3, 74.8, 74.2, 75.6, 74.9, 74.4, 75.1, 74.7, 63.8,
  51.5,
];

const PSCELL_HOURS = [
  75.2, 74.8, 61.0, 52.4, 49.8, 50.6, 51.2, 50.1, 49.5, 51.8, 52.6, 51.9, 50.4,
  49.7, 50.8, 51.3, 52.0, 51.1, 50.2, 49.9, 51.6, 52.3, 51.0, 50.7,
];

const DIPS: Readonly<Record<string, readonly number[]>> = {
  pscell_change_sr: PSCELL_14,
  sgnb_add_sr: [96.4, 91.2],
};

const EPISODE_R12 = {
  id: "019a8c37-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  name: "R-12",
  started_on: "2026-11-16",
  network_wide: true,
  cell_count: 23,
};

const MISSING: Readonly<
  Record<string, [string, CellSeriesPoint["missing_reason"]]>
> = {
  dl_throughput: [
    "2026-11-09",
    { code: "zero_division", text: "/0 in the source" },
  ],
  availability: ["2026-11-12", { code: "outage", text: "Outage" }],
};

function valueAt(code: string, index: number, count: number, noise: number) {
  const { median, spread } = KPI_NORMALS[code] ?? { median: 50, spread: 5 };
  const dips = DIPS[code] ?? [];
  const fromEnd = count - 1 - index;
  const dip = dips[dips.length - 1 - fromEnd];
  if (dip !== undefined) return dip;
  return round1(median + (noise - 0.5) * spread * 0.6);
}

function dailyPoint(code: string, day: string, value: number | null) {
  const { median, spread } = KPI_NORMALS[code] ?? { median: 50, spread: 5 };
  const [missingDay, reason] = MISSING[code] ?? [null, null];
  const missing = day === missingDay;
  return {
    day,
    hour: null,
    value: missing ? null : value,
    low: round1(median - spread),
    high: round1(median + spread),
    median,
    missing_reason: missing ? reason : null,
    coverage: { hours: day === "2026-11-16" ? 21 : 24, of: 24 },
  };
}

export function dailySeries(code: string, days: number): CellSeries {
  const random = seeded(days * 31 + code.length);
  const list = daysTo(AS_OF, days);
  const points = list.map((day, index) =>
    dailyPoint(code, day, valueAt(code, index, days, random())),
  );
  return {
    cell_id: CELL_NR04122,
    kpi_code: code,
    unit: unitOf(code),
    grain: "day",
    points,
    granularity: "hourly",
    baseline_window_days: 28,
    baseline_gap: null,
    episodes: [EPISODE_R12],
    days_loaded: points.filter((point) => point.value !== null).length,
  };
}

const hourMedian = (code: string, hour: number) =>
  round1((KPI_NORMALS[code]?.median ?? 50) + ((hour % 6) - 2.5) * 0.2);

export function hourSeries(code: string, day: string): CellSeries {
  const random = seeded(Number(day.slice(-2)) * 7 + code.length);
  const latest = day === AS_OF && code === "pscell_change_sr";
  const spread = KPI_NORMALS[code]?.spread ?? 5;
  const points = Array.from({ length: 24 }, (_, hour) => {
    const median = hourMedian(code, hour);
    const value = latest
      ? (PSCELL_HOURS[hour] ?? null)
      : round1(median + (random() - 0.5) * spread * 0.6);
    const edges = {
      low: round1(median - spread),
      high: round1(median + spread),
    };
    return {
      day,
      hour,
      value,
      ...edges,
      median,
      missing_reason: null,
      coverage: null,
    };
  });
  return {
    ...dailySeries(code, 1),
    grain: "hour",
    points,
    days_loaded: null,
  };
}
// D5's series (D5 §6): any KPI over 14, 28 or 90 days to 17 Nov with its normal and R-12, and a day by hour against each hour's median.
