export const clockFixtures = {
  referenceMorning: "2026-11-18T05:40:00Z",
  afternoon: "2026-11-18T12:00:00Z",
  afterWindow: "2026-11-21T05:40:00Z",
} as const satisfies Record<string, string>;

export type ClockFixture = keyof typeof clockFixtures;

export const CLOCK_FIXTURE_NAMES = Object.keys(
  clockFixtures,
) as readonly ClockFixture[];
// The named clocks of 11 §2.3, in UTC: the reference morning (08:40 Asia/Riyadh), the afternoon (15:00) and after the window (21 Nov).
