import type { EpisodeKpi, EpisodeSeries } from "../lib/episode-types";
import { episodeFixtures } from "./episode.fixtures";

type Normal = { median: number; low: number; high: number };

const NO_ROWS = { code: "blank", text: "No rows in the files" } as const;

const day = (index: number) => `2026-11-${String(4 + index).padStart(2, "0")}`;

function seriesOf(
  episodeId: string,
  kpi: EpisodeKpi,
  normal: Normal,
  values: (number | null)[],
  hourly: boolean,
): EpisodeSeries {
  const { cell_count: cells, ...ref } = kpi;
  return {
    episode_id: episodeId,
    kpi: ref,
    cell_count: cells,
    normal,
    points: values.map((value, index) => ({
      day: day(index),
      value,
      low: normal.low,
      high: normal.high,
      coverage: hourly ? { hours: index === 12 ? 21 : 24, of: 24 } : null,
      missing_reason: value === null ? NO_ROWS : null,
    })),
  };
}

const { ringR12, episode214 } = episodeFixtures;
const [pscell, sgnb, throughput] = ringR12.kpis as [
  EpisodeKpi,
  EpisodeKpi,
  EpisodeKpi,
];

export const episodeSeriesFixtures: Record<string, EpisodeSeries> = {
  [`${ringR12.id}:pscell_change_sr`]: seriesOf(
    ringR12.id,
    pscell,
    { median: 74.5, low: 71.8, high: 77.2 },
    [
      74.3,
      75.1,
      74.6,
      73.8,
      75.2,
      null,
      74.1,
      75.4,
      74.8,
      74.2,
      75.0,
      74.6,
      64.2,
      55.8,
    ],
    true,
  ),
  [`${ringR12.id}:sgnb_addition_sr`]: seriesOf(
    ringR12.id,
    sgnb,
    { median: 97.6, low: 96.8, high: 98.4 },
    [
      97.5, 97.8, 97.4, 97.6, 97.9, 97.6, 97.5, 97.7, 97.6, 97.4, 97.8, 97.6,
      92.3, 88.9,
    ],
    true,
  ),
  [`${ringR12.id}:dl_throughput`]: seriesOf(
    ringR12.id,
    throughput,
    { median: 58, low: 52, high: 64 },
    [58, 59, 57, 58, 60, 58, 57, 59, 58, 57, 59, 58, 31, 24],
    true,
  ),
  [`${episode214.id}:pscell_change_sr`]: seriesOf(
    episode214.id,
    { ...pscell, cell_count: 214 },
    { median: 74.5, low: 71.8, high: 77.2 },
    [
      74.2, 75.0, 74.6, 73.9, 74.8, 75.3, 74.4, 74.9, 73.8, 74.7, 75.1, 66.0,
      58.7, 51.5,
    ],
    false,
  ),
};
// D3's series (D3 §6): each KPI of ring R-12 over the 14 days to 17 Nov with one missing day, and the 214-cell episode's fall from 15 Nov.
