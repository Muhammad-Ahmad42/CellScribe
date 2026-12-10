import type {
  WorklistEpisodeRow,
  WorklistRow,
} from "../lib/worklist-page-types";
import { ISSUE_NR04122 } from "./board-rows";
import { drawnSparks } from "./drawn-sparks";
import { cause } from "./issue-row-builder";
import { issueRow, kpiOf, triageOf, YOU } from "./worklist-page-rows";

export const EPISODE_214 = "019a8c38-3c4d-7e5f-8a60-7b8c9d0e1f03";
export const ISSUE_NR05331 = "019a8c3e-ae11-7c33-8d44-5533aa0533b1";
export const ISSUE_NR01072 = "019a8c3e-8c45-7e63-a041-50ac7d9eb004";

const episode: WorklistEpisodeRow = {
  kind: "episode",
  id: EPISODE_214,
  rank: 1,
  name: "PSCell change success fell across 214 cells",
  cell_count: 214,
  days: 3,
  kpi: kpiOf("pscell"),
  value: 51.5,
  normal: 74.5,
  missing_reason: null,
  trend: {
    values: [
      74.2, 75.0, 74.6, 73.9, 74.8, 75.3, 74.4, 74.9, 73.8, 74.7, 75.1, 70.2,
      63.8, 51.5,
    ],
    band: { low: 71.8, high: 77.2 },
    episode_from: "2026-11-15",
  },
  cause: {
    code: "x2_link_fault",
    family: "Transport",
    name: "X2 link degraded",
    confidence_pct: 82,
    confidence_word: "High",
  },
  cause_state: "named",
  impact_count: 18400,
  impact_unit: "failed",
  severity: "critical",
  triage: {
    state: "new",
    assignee: null,
    allowed_actions: ["assign", "watch"],
    withheld_actions: [],
  },
};

const nr04122 = issueRow({
  id: ISSUE_NR04122,
  rank: 2,
  cell: "NR_0412_2",
  kpi: "pscell",
  value: 51.5,
  normal: 74.5,
  impact: 4812,
  unit: "failed",
  cause: cause("x2_link_fault", "Transport", "X2 link degraded", 82, "High"),
  severity: "critical",
  trend: drawnSparks.nr04122,
  triage: triageOf(ISSUE_NR04122, "assigned", YOU, 3),
});

const nr03881 = issueRow({
  id: "019a8c3e-6a23-7c41-8d2f-3e8a5b7c9f02",
  rank: 3,
  cell: "NR_0388_1",
  band: "n41",
  kpi: "rrc",
  value: 96.1,
  normal: 99.2,
  impact: 2210,
  unit: "failed",
  cause: cause("uplink_interference", "Interference", "Uplink", 58, "Medium"),
  severity: "major",
  trend: drawnSparks.nr03881,
  triage: triageOf("019a8c3e-6a23-7c41-8d2f-3e8a5b7c9f02", "watching"),
});

const nr02913 = issueRow({
  id: "019a8c3e-7b34-7d52-9e30-4f9b6c8daf03",
  rank: 4,
  cell: "NR_0291_3",
  kpi: "dl",
  value: 38,
  normal: 61,
  impact: 3380,
  unit: "users",
  cause: cause("cell_congestion", "Capacity", "Cell congestion", 64, "Medium"),
  severity: "major",
  trend: drawnSparks.nr02913,
  triage: triageOf("019a8c3e-7b34-7d52-9e30-4f9b6c8daf03", "assigned", {
    id: "019a6e8d-5a10-7b20-8c30-4d40e50f6071",
    name: "Sara Nasser",
  }),
});

const nr01072 = issueRow({
  id: ISSUE_NR01072,
  rank: 5,
  cell: "NR_0107_2",
  kpi: "drop",
  value: 1.9,
  normal: 0.6,
  impact: 1204,
  unit: "drops",
  cause: null,
  severity: "major",
  trend: drawnSparks.nr01072,
});

const nr06143 = issueRow({
  id: "019a8c3e-9d56-7f74-b152-61bd8eafc105",
  rank: 6,
  cell: "NR_0614_3",
  band: "n28",
  kpi: "ho",
  value: 97.8,
  normal: 98.9,
  impact: 640,
  unit: "failed",
  cause: cause("missing_neighbour", "Mobility", "Missing neighbour", 34, "Low"),
  severity: "minor",
  trend: drawnSparks.nr06143,
});

const nr05331 = {
  ...issueRow({
    id: ISSUE_NR05331,
    rank: 7,
    cell: "NR_0533_1",
    kpi: "sgnb",
    value: null,
    normal: 97.4,
    impact: null,
    unit: null,
    cause: null,
    severity: "minor",
    trend: {
      values: [
        97.5,
        97.2,
        97.6,
        97.3,
        97.4,
        97.1,
        97.5,
        97.4,
        97.2,
        97.6,
        97.3,
        97.5,
        97.4,
        null,
      ],
      band: { low: 96.8, high: 98.1 },
      episode_from: null,
    },
  }),
  missing_reason: { code: "zero_division", text: "/0 in the source" },
  cause_state: "none",
} satisfies WorklistRow;

export const BOARD_WORKLIST: readonly WorklistRow[] = [
  episode,
  nr04122,
  nr03881,
  nr02913,
  nr01072,
  nr06143,
  nr05331,
];
// The Tables board's seven worklist rows in order (D2 §6): the 214-cell episode, NR_0412_2 assigned to you, then five issues to NR_0533_1.
