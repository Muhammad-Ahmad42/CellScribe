import type { EpisodeDetail } from "../lib/episode-types";
import { EPISODE_R12, LOAD_17_NOV } from "./issue-nr04122";
import { RUN_17_NOV } from "./issue-row-builder";

export const EPISODE_214 = "019a8c38-3c4d-7e5f-8a60-7b8c9d0e1f03";
export const RUN_LATER = "019a8c50-2d3e-7f40-8a51-b6c7d8e9f001";

const PSCELL = {
  code: "pscell_change_sr",
  name: "PSCell change success",
  unit: "%",
  better: "higher",
} as const;

const TRANSPORT = {
  code: "x2_link_fault",
  family: "Transport",
  name: "X2 link degraded",
  confidence_pct: 82,
  confidence_word: "High",
};

const RUN = {
  id: RUN_17_NOV,
  kind: "daily",
  day: "2026-11-17",
  state: "done",
  superseded_by: null,
} as const;

const NORTH_CLUSTER = {
  id: "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60",
  name: "North cluster",
  kind: "cluster",
} as const;

const ringR12: EpisodeDetail = {
  id: EPISODE_R12,
  name: "Transport drop · ring R-12",
  severity: "critical",
  started_on: "2026-11-16",
  ended_on: null,
  started_at: "2026-11-15T22:00:00Z",
  cell_count: 23,
  site_count: 8,
  kpis: [
    { ...PSCELL, cell_count: 12 },
    {
      code: "sgnb_addition_sr",
      name: "SgNB addition success",
      unit: "%",
      better: "higher",
      cell_count: 7,
    },
    {
      code: "dl_throughput",
      name: "Downlink throughput",
      unit: "Mbps",
      better: "higher",
      cell_count: 4,
    },
  ],
  groups: [NORTH_CLUSTER],
  impact: [
    { kpi_code: "pscell_change_sr", count: 12960, unit: "failed" },
    { kpi_code: "sgnb_addition_sr", count: 5410, unit: "failed" },
    { kpi_code: "dl_throughput", count: 6880, unit: "users" },
  ],
  cause: TRANSPORT,
  cause_state: "named",
  load_id: LOAD_17_NOV,
  run: RUN,
  partial: null,
  stale: null,
};

const episode214: EpisodeDetail = {
  ...ringR12,
  id: EPISODE_214,
  name: "PSCell change success fell across 214 cells",
  started_on: "2026-11-15",
  ended_on: "2026-11-17",
  started_at: null,
  cell_count: 214,
  site_count: 76,
  kpis: [{ ...PSCELL, cell_count: 214 }],
  groups: [
    NORTH_CLUSTER,
    {
      ...NORTH_CLUSTER,
      id: "019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a61",
      name: "North region",
      kind: "region",
    },
  ],
  impact: [{ kpi_code: "pscell_change_sr", count: 18400, unit: "failed" }],
};

export const episodeFixtures = {
  ringR12,
  episode214,
  noSharedCause: {
    ...ringR12,
    cause: null,
    cause_state: "not_enough_data",
  },
  superseded: {
    ...ringR12,
    run: { ...RUN, state: "superseded", superseded_by: RUN_LATER },
  },
  stale: {
    ...ringR12,
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  },
  partial: {
    ...ringR12,
    partial: {
      files_loaded: 3,
      files_expected: 4,
      load_id: LOAD_17_NOV,
      missing: ["Alarm data"],
    },
  },
} satisfies Record<string, EpisodeDetail>;
// D3's episodes (D3 §6): ring R-12 as E6's first card, the 214-cell episode of the Tables and Cards boards, and their marked forms.
