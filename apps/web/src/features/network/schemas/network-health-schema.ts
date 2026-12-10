import {
  type components,
  groupKindValues,
  heatmapGapValues,
  ignoredFilterValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type HeatmapPage = components["schemas"]["HeatmapPage"];
export type HeatmapRowData = HeatmapPage["data"][number];
export type HeatmapSquare = components["schemas"]["HeatmapSquare"];
export type HeatmapGap = components["schemas"]["HeatmapGap"];
export type SitePage = components["schemas"]["SitePage"];
export type NetworkSite = components["schemas"]["NetworkSite"];
export type SiteCell = components["schemas"]["SiteCell"];
export type CellState = components["schemas"]["CellState"];
export type HealthGroupPage = components["schemas"]["GroupPage"];
export type IgnoredFilterName = components["schemas"]["IgnoredFilter"];
export type HealthSeverity = components["schemas"]["Severity"];
export type HealthPeriod = 7 | 14 | 28;

export interface NetworkHealthFilters {
  group?: string;
  band?: readonly string[];
  severity?: readonly HealthSeverity[];
  kpi?: string;
  cause?: readonly string[];
  days?: HealthPeriod;
  cursor?: string;
  limit?: number;
}

export interface MapTiles {
  style: string | null;
  webgl: boolean;
}

const text = z.string().check(z.minLength(1));
const day = z.iso.date();
const count = z.int().check(z.gte(0));
const groupRef = z.object({
  id: z.uuid(),
  name: text,
  kind: z.enum(groupKindValues),
});
const kpiRef = z.object({
  code: text,
  name: text,
  unit: text,
  better: z.enum(["higher", "lower"]),
});
const marks = {
  ignored_filters: z.array(z.enum(ignoredFilterValues)),
  partial: z.nullable(
    z.object({
      files_loaded: count,
      files_expected: count,
      load_id: z.uuid(),
      missing: z.optional(z.array(text)),
    }),
  ),
  stale: z.nullable(
    z.object({
      last_file_at: z.iso.datetime({ offset: true }),
      usual_at: z.nullable(text),
    }),
  ),
};

const squareSchema = z.object({
  day,
  level: z.nullable(z.int().check(z.gte(0), z.lte(3))),
  critical: z.boolean(),
  gap: z.nullable(z.enum(heatmapGapValues)),
  normal_days: z.nullable(z.object({ have: count, needed: count })),
  below: z.nullable(count),
  total: z.nullable(count),
  worst: z.nullable(
    z.object({
      kpi: kpiRef,
      value: z.nullable(z.number()),
      normal: z.nullable(z.number()),
    }),
  ),
});

const groupRow = z.object({
  kind: z.literal("group"),
  id: z.uuid(),
  name: text,
  cell_count: count,
  squares: z.array(squareSchema),
});
const cellRow = z.object({
  kind: z.literal("cell"),
  id: z.int(),
  name: text,
  squares: z.array(squareSchema),
});

export const heatmapPageSchema = z.object({
  data: z.array(z.union([groupRow, cellRow])),
  next_cursor: z.nullable(text),
  total: count,
  from: z.nullable(day),
  to: z.nullable(day),
  days: z.array(day),
  group: z.nullable(groupRef),
  ...marks,
});

const siteCell = z.object({
  id: z.int(),
  name: text,
  band: z.nullable(text),
  azimuth_deg: z.nullable(z.number()),
  state: z.enum(["critical", "major", "minor", "normal", "no_data"]),
  top_issue_id: z.nullable(z.uuid()),
});

export const sitePageSchema = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      code: text,
      lat: z.nullable(z.number()),
      lon: z.nullable(z.number()),
      state: z.enum(["critical", "major", "minor", "normal", "no_data"]),
      cell_count: count,
      cells: z.array(siteCell),
    }),
  ),
  next_cursor: z.nullable(text),
  total: count,
  day: z.nullable(day),
  without_coordinates: count,
  group: z.nullable(groupRef),
  ...marks,
});

export const healthGroupPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      kind: z.enum(groupKindValues),
      name: text,
      cell_count: count,
    }),
  ),
  next_cursor: z.nullable(text),
});
// D6's types from the contract and the Zod schemas of its reads (D6 §6): the heatmap page, the sites page, the groups and the map's tiles.
