import type {
  CongestionState,
  Forecast,
  ForecastPoint,
  ForecastReason,
} from "../schemas/forecast-schema";
import { forecastGroups, groupRefOf } from "./forecast-groups.fixtures";

export const AS_OF_DAY = "2026-11-17";
export const NEXT_HOUR_START = "2026-11-18T12:00:00Z";
const WEEKS_SHOWN = 8;
const DAY_MS = 86_400_000;
const STATES: readonly CongestionState[] = ["normal", "busy", "congested"];

export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function shiftDays(day: string, days: number): string {
  const time = Date.parse(`${day}T00:00:00Z`) + days * DAY_MS;
  return new Date(time).toISOString().slice(0, 10);
}

const tenth = (value: number) => Math.round(value * 10) / 10;

function trendPoints(now: number, change: number): ForecastPoint[] {
  return Array.from({ length: WEEKS_SHOWN }, (_, index) => {
    const back = WEEKS_SHOWN - 1 - index;
    return {
      period_start: shiftDays(AS_OF_DAY, -7 * back),
      value: tenth(now - change * back),
    };
  });
}

function projectionPoints(now: number, change: number, limit: number) {
  const weeks = Math.ceil((now - limit) / -change);
  return Array.from({ length: weeks }, (_, index) => ({
    period_start: shiftDays(AS_OF_DAY, 7 * (index + 1)),
    value: tenth(Math.max(limit, now + change * (index + 1))),
  }));
}

export type RowSeed = {
  id: number;
  name: string;
  site: string;
  now: number;
  limit: number;
  change: number;
  risk: [CongestionState, CongestionState];
};

function base(seed: RowSeed): Omit<Forecast, "weeks_to_congestion"> {
  const group = seed.id % 2 ? forecastGroups.south : forecastGroups.north;
  const [now, next] = seed.risk;
  return {
    cell: {
      id: seed.id,
      name: seed.name,
      site: seed.site,
      band: "n78",
      groups: [groupRefOf(group)],
    },
    kpi: {
      code: "dl_throughput",
      name: "Downlink throughput",
      unit: "Mbps",
      direction: "falling",
    },
    congestion_on: null,
    reason: null,
    last_data_on: AS_OF_DAY,
    now: seed.now,
    limit: seed.limit,
    change_per_week: seed.change,
    trend: { grain: "week", points: trendPoints(seed.now, seed.change) },
    projection: [],
    next_hour: { now, next, hour_start: NEXT_HOUR_START },
  };
}

export function projectedRow(seed: RowSeed): Forecast {
  const projection = projectionPoints(seed.now, seed.change, seed.limit);
  const weeks = projection.length;
  return {
    ...base(seed),
    weeks_to_congestion: weeks,
    congestion_on: shiftDays(AS_OF_DAY, 7 * weeks),
    projection,
  };
}

export function unprojectedRow(seed: RowSeed, reason: ForecastReason) {
  const row: Forecast = { ...base(seed), weeks_to_congestion: null, reason };
  if (reason === "no_recent_data") {
    const last = shiftDays(AS_OF_DAY, -6);
    return { ...row, last_data_on: last, now: null, next_hour: null };
  }
  if (reason === "not_enough_history") {
    const points = row.trend.points.slice(-2);
    return { ...row, change_per_week: null, trend: { ...row.trend, points } };
  }
  return { ...row, change_per_week: tenth(seed.change / 10) };
}

export function seedOf(index: number, next: () => number): RowSeed {
  const site = String(100 + Math.floor(next() * 900)).padStart(4, "0");
  const sector = 1 + Math.floor(next() * 3);
  const limit = 30;
  const change = -tenth(0.4 + next() * 1.2);
  const weeks = 4 + Math.floor(index / 4);
  return {
    id: 4120 + index,
    name: `NR_${site}_${sector}`,
    site,
    limit,
    change,
    now: tenth(limit + -change * (weeks - 0.5)),
    risk: [
      STATES[Math.floor(next() * 2)] ?? "normal",
      STATES[Math.floor(next() * 3)] ?? "normal",
    ],
  };
}
// Mock only: D8's forecast rows from a seed: eight weekly points, the projection to the limit, and the three reasons for none.
