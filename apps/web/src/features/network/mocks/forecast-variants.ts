export const FORECAST_VARIANT_NAMES = [
  "forecastsDailyOnly",
  "forecastsStale",
  "forecastsNotEnoughHistory",
  "forecastsCellPageWithheld",
  "forecastsGroupsFail",
  "forecastsMoreFails",
] as const;

export type ForecastVariant = (typeof FORECAST_VARIANT_NAMES)[number];

export const FORECAST_VARIANTS: readonly string[] = FORECAST_VARIANT_NAMES;
// D8's switcher variants (D8 §6, §8): daily only, stale, little history, no cell page, the groups or the next page failing.
