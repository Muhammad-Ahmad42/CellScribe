const VARIANTS = [
  "cellNoBaseline",
  "cellDailyOnly",
  "cellForecastShort",
  "cellNotAssigned",
  "cellNotFound",
  "cellSeriesFails",
  "cellIssuesFails",
  "cellNeighboursFails",
  "cellEventsFails",
  "cellForecastFails",
  "cellMoreFails",
] as const;

export type CellPageVariant = (typeof VARIANTS)[number];

export const CELL_PAGE_VARIANTS: readonly string[] = VARIANTS;

export function cellPageVariant(chosen: string | null): CellPageVariant | null {
  return VARIANTS.find((name) => name === chosen) ?? null;
}
// D5's fixture variants for the scenario switcher (D5 §6, §8): no normal yet, daily data, a short forecast, 403 and 404, one part failing.
