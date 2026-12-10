import type {
  HeatmapPage,
  HeatmapRowData,
  HeatmapSquare,
  MapTiles,
  NetworkHealthFilters,
  SitePage,
} from "../schemas/network-health-schema";
import { heatmapFixtures } from "./network-health-heatmap.fixtures";
import { healthGroupRef, healthGroups } from "./network-health-groups.fixtures";
import type { NetworkHealthVariant } from "./network-health-variants";

const PAGE_SIZE = 50;
const OPEN_BANDS = ["n78", "n41"];
const OCTOBER = Array.from(
  { length: 11 },
  (_, index) => `2026-10-${String(21 + index)}`,
);
const BEFORE = [...OCTOBER, "2026-11-01", "2026-11-02", "2026-11-03"];

export type Variant = NetworkHealthVariant | null;

export function matchesFilters(
  filters: NetworkHealthFilters,
  variant: Variant,
) {
  if (variant === "networkHealthNoMatch") return false;
  const { severity = [], band = [] } = filters;
  const severe = !severity.length || severity.some((s) => s !== "minor");
  const known = !band.length || band.some((b) => OPEN_BANDS.includes(b));
  return severe && known;
}

export function knownGroup(group: string | undefined, variant: Variant) {
  if (!group || variant === "networkHealthUnknownGroup") return null;
  return healthGroupRef(group);
}

function quiet(square: HeatmapSquare, day: string): HeatmapSquare {
  return { ...square, day, level: 0, critical: false, worst: null };
}

function resizeRow(row: HeatmapRowData, days: number): HeatmapRowData {
  const first = row.squares[0];
  if (days === 7) return { ...row, squares: row.squares.slice(-7) };
  if (!first) return row;
  const before = BEFORE.map((day) => quiet(first, day));
  return { ...row, squares: [...before, ...row.squares] };
}

export function resizeHeatmap(page: HeatmapPage, days = 14): HeatmapPage {
  if (days === 14 || page.days.length === 0) return page;
  const range = days === 7 ? page.days.slice(-7) : [...BEFORE, ...page.days];
  return {
    ...page,
    from: range[0] ?? page.from,
    days: range,
    data: page.data.map((row) => resizeRow(row, days)),
  };
}

export function heatmapBase(variant: Variant, group: string | undefined) {
  if (variant === "networkHealthNoGroups") {
    return { ...heatmapFixtures.heatmapGroups14d, data: [], total: 0 };
  }
  if (variant === "networkHealthNoBaseline" && !group) {
    return heatmapFixtures.heatmapNoBaseline;
  }
  const shown = knownGroup(group, variant);
  if (shown) return { ...heatmapFixtures.heatmapNorthCells, group: shown };
  const page = heatmapFixtures.heatmapGroups14d;
  return group ? { ...page, ignored_filters: ["group" as const] } : page;
}

export function pageOf<T>(rows: readonly T[], cursor: string | undefined) {
  const from = Number(cursor ?? 0) || 0;
  const to = from + PAGE_SIZE;
  return {
    rows: rows.slice(from, to),
    next: to < rows.length ? String(to) : null,
  };
}

export function emptied<T extends { data: unknown[]; total: number }>(page: T) {
  return { ...page, data: [], total: 0, next_cursor: null };
}

export function tilesFor(variant: Variant): MapTiles {
  if (variant === "networkHealthNoWebgl") return { style: null, webgl: false };
  if (variant === "networkHealthTilesFail") {
    return { style: "/map-tiles/missing-style.json", webgl: true };
  }
  return { style: null, webgl: true };
}

export const groupsFor = (variant: Variant) =>
  variant === "networkHealthNoGroups"
    ? { data: [], next_cursor: null }
    : healthGroups;

export type { SitePage };
// Mock only: D6's reads as the API cuts them: the period's days, filters that match nothing, a group known or not, 50 a page.
