import { z } from "zod";

export const THEMES = ["daylight", "midnight"] as const;
export const DISTANCE_UNITS = ["metric", "imperial"] as const;

export const preferencesSchema = z.object({
  theme: z.enum(THEMES),
  distance: z.enum(DISTANCE_UNITS),
});

export type ThemeName = (typeof THEMES)[number];
export type DistanceUnit = (typeof DISTANCE_UNITS)[number];
export type Preferences = z.infer<typeof preferencesSchema>;
// The phone's own preferences that outlast a restart: the theme (K9) and the distance unit (K9-Q1).
