import type { CellSeries, EpisodePage } from "../lib/worklist-types";
import { drawnSparks } from "./drawn-sparks";
import { CHECKED_AT } from "./issue-pages.fixtures";
import { EPISODE_R12 } from "./issue-nr04122";

const DAILY = [
  74.1, 75.0, 74.6, 73.9, 75.3, 74.8, 74.2, 75.6, 74.9, 74.4, 75.1, 74.7, 63.8,
  51.5,
];

const HOURLY = [
  75.2, 74.8, 61.0, 52.4, 49.8, 50.6, 51.2, 50.1, 49.5, 51.8, 52.6, 51.9, 50.4,
  49.7, 50.8, 51.3, 52.0, 51.1, 50.2, 49.9, 51.6, 52.3, 51.0, 50.7,
];

const day = (index: number) => `2026-11-${String(4 + index).padStart(2, "0")}`;

export const seriesFixtures = {
  nr04122Daily: {
    cell_id: 4182,
    kpi_code: "pscell_change_sr",
    unit: "%",
    grain: "day",
    points: DAILY.map((value, index) => ({
      day: day(index),
      hour: null,
      value,
      low: 71.8,
      high: 77.2,
    })),
  },
  nr04122Hourly: {
    cell_id: 4182,
    kpi_code: "pscell_change_sr",
    unit: "%",
    grain: "hour",
    points: HOURLY.map((value, hour) => ({
      day: "2026-11-17",
      hour,
      value,
      low: 71.8,
      high: 77.2,
    })),
  },
} satisfies Record<string, CellSeries>;

const day17NovMvp: EpisodePage["data"] = [
  {
    id: EPISODE_R12,
    name: "Transport drop · R-12",
    severity: "critical",
    start: "2026-11-16",
    end: null,
    cell_count: 23,
    site_count: 8,
    kpi_short_names: ["PSCell change", "SgNB addition", "DL throughput"],
    cause: { family: "Transport", confidence_pct: 82, confidence_word: "High" },
    spark: drawnSparks.ringR12,
  },
  {
    id: "019a8c38-2b3c-7d4e-8f50-6b7c8d9e0f02",
    name: "RRC setup dip · Central",
    severity: "major",
    start: "2026-11-17",
    end: "2026-11-17",
    cell_count: 9,
    site_count: 4,
    kpi_short_names: ["RRC setup success"],
    cause: {
      family: "Interference",
      confidence_pct: 58,
      confidence_word: "Medium",
    },
    spark: drawnSparks.central,
  },
];

const [r12, central] = day17NovMvp;

const episodes = (data: EpisodePage["data"]): EpisodePage => ({
  checked_at: CHECKED_AT,
  data,
  next_cursor: null,
});

export const episodesFixtures = {
  day17Nov: episodes([
    {
      ...r12!,
      name: "Transport drop · ring R-12",
      start: "2026-11-15T22:00:00Z",
    },
    {
      ...central!,
      start: "2026-11-17T15:00:00Z",
      end: "2026-11-17T20:00:00Z",
    },
  ]),
  day17NovMvp: episodes(day17NovMvp),
  none: episodes([]),
} satisfies Record<string, EpisodePage>;
// D4's series (14 days and 17 Nov by hour, D4 §4.1) and E6's episodes (E6 §4): at V1, in the MVP, and none.
