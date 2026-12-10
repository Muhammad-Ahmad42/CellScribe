import type {
  HeatmapPage,
  NetworkHealthFilters,
  SitePage,
} from "../schemas/network-health-schema";
import {
  heatmapBase,
  knownGroup,
  matchesFilters,
  pageOf,
  resizeHeatmap,
  type Variant,
} from "./network-health-mock-read";
import { sitesFixtures } from "./network-health-sites.fixtures";

export function cutHeatmap(
  filters: NetworkHealthFilters,
  variant: Variant,
  patch: Partial<HeatmapPage> = {},
): HeatmapPage {
  const base = { ...heatmapBase(variant, filters.group), ...patch };
  const resized = resizeHeatmap(base, filters.days);
  const all = matchesFilters(filters, variant) ? resized.data : [];
  const { rows, next } = pageOf(all, filters.cursor);
  return structuredClone({
    ...resized,
    data: rows,
    next_cursor: next,
    total: all.length,
  });
}

export function cutSites(
  filters: NetworkHealthFilters,
  variant: Variant,
  patch: Partial<SitePage> = {},
): SitePage {
  const group = knownGroup(filters.group, variant);
  const base = { ...sitesFixtures.sitesNorth, ...patch };
  const unknown = filters.group && !group;
  const shown = matchesFilters(filters, variant) ? base.data : [];
  const { rows, next } = pageOf(shown, filters.cursor);
  return structuredClone({
    ...base,
    data: rows,
    next_cursor: next,
    total: shown.length,
    without_coordinates: shown.length ? base.without_coordinates : 0,
    group,
    ignored_filters: unknown ? ["group" as const] : [],
  });
}
// Mock only: D6's two pages as the API cuts them from the fixtures (D6 §6): the variant's rows, a group known or not, 50 a page.
