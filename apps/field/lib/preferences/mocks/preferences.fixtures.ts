import type { Preferences } from "../preferences-schema";

export const preferenceFixtures = {
  defaults: { theme: "daylight", distance: "metric" },
  midnightImperial: { theme: "midnight", distance: "imperial" },
} satisfies Record<string, Preferences>;
// Preference fixtures: Daylight and metric by default (P91, K9-Q1), and the other choice of each.
