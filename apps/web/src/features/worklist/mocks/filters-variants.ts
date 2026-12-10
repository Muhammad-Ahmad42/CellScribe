export const FILTERS_VARIANTS = [
  "filterGroupsFail",
  "filterBandsFail",
  "filterKpisFail",
  "filterCausesFail",
  "filterListsRateLimited",
  "filterListsEmpty",
  "filterListsSlow",
  "filtersUnknownValue",
] as const;
// O15's scenario switcher variants (O15 §8): the lists failing, rate limited, empty or slow, and an address value that no longer applies.
