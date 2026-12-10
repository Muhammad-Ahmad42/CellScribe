import type { IssueRow } from "../lib/worklist-types";
import { drawnSparks } from "./drawn-sparks";
import { cause, notes, R12_SPARK, row } from "./issue-row-builder";

export const ISSUE_NR04122 = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";

const transport = (pct: number) =>
  cause("x2_link_fault", "Transport", "X2 link degraded", pct, "High");

export const nr04122Row = row({
  id: ISSUE_NR04122,
  rank: 1,
  cell: "NR_0412_2",
  episode: "R-12",
  kpi: "PSCell change success",
  unit: "%",
  figures: { value: 51.5, normal: 74.5, impact: 4812, per: "failed" },
  cause: transport(82),
  severity: "critical",
  trend: drawnSparks.nr04122,
  note: notes.forYou,
});

const nr04151 = row({
  id: "019a8c3e-ae67-7085-8263-72ce9fb0d206",
  rank: 2,
  cell: "NR_0415_1",
  episode: "R-12",
  kpi: "Downlink throughput",
  unit: "Mbps",
  figures: { value: 22, normal: 58, impact: 4130, per: "users" },
  cause: transport(71),
  severity: "critical",
  trend: {
    values: [58, 59, 57, 58, 60, 58, 57, 59, 58, 57, 59, 58, 31, 22],
    band: { low: 52, high: 64 },
    episode_from: "2026-11-16",
  },
  note: notes.waitingFor("Transport team"),
});

const nr04121 = row({
  id: "019a8c3e-b012-7c21-8a3f-9d1e2c4b6a07",
  rank: 3,
  cell: "NR_0412_1",
  episode: "R-12",
  kpi: "PSCell change success",
  unit: "%",
  figures: { value: 58.2, normal: 75.1, impact: 3940, per: "failed" },
  cause: transport(79),
  severity: "critical",
  trend: {
    ...R12_SPARK,
    values: [...R12_SPARK.values.slice(0, 12), 66.1, 58.2],
  },
  note: notes.approved,
});

const nr04133 = row({
  id: "019a8c3e-c123-7d32-9b40-ae2f3d5c7b08",
  rank: 4,
  cell: "NR_0413_3",
  episode: "R-12",
  kpi: "SgNB addition success",
  unit: "%",
  figures: { value: 88.4, normal: 97.6, impact: 2615, per: "failed" },
  cause: transport(76),
  severity: "critical",
  trend: {
    values: [
      97.5, 97.8, 97.4, 97.6, 97.9, 97.6, 97.5, 97.7, 97.6, 97.4, 97.8, 97.6,
      92.3, 88.4,
    ],
    band: { low: 96.8, high: 98.4 },
    episode_from: "2026-11-16",
  },
  note: notes.approved,
});

const nr03881 = row({
  id: "019a8c3e-6a23-7c41-8d2f-3e8a5b7c9f02",
  rank: 6,
  cell: "NR_0388_1",
  episode: "Central",
  kpi: "RRC setup success",
  unit: "%",
  figures: { value: 96.1, normal: 99.2, impact: 2210, per: "failed" },
  cause: cause(
    "uplink_interference",
    "Interference",
    "Uplink interference",
    58,
    "Medium",
  ),
  severity: "major",
  trend: drawnSparks.nr03881,
  note: notes.waitingFor("RAN optimisation", true),
});

const nr02913 = row({
  id: "019a8c3e-7b34-7d52-9e30-4f9b6c8daf03",
  rank: 5,
  cell: "NR_0291_3",
  episode: null,
  kpi: "Downlink throughput",
  unit: "Mbps",
  figures: { value: 38, normal: 61, impact: 3380, per: "users" },
  cause: cause("cell_congestion", "Capacity", "Cell congestion", 64, "Medium"),
  severity: "major",
  trend: drawnSparks.nr02913,
  note: notes.waitingFor("RAN optimisation"),
});

const nr01072 = row({
  id: "019a8c3e-8c45-7e63-a041-50ac7d9eb004",
  rank: 7,
  cell: "NR_0107_2",
  episode: null,
  kpi: "Call drop rate",
  unit: "%",
  figures: { value: 1.9, normal: 0.6, impact: 1204, per: "drops" },
  cause: null,
  severity: "major",
  trend: drawnSparks.nr01072,
  note: notes.noData,
});

const nr06143 = row({
  id: "019a8c3e-9d56-7f74-b152-61bd8eafc105",
  rank: 8,
  cell: "NR_0614_3",
  episode: null,
  kpi: "Handover success",
  unit: "%",
  figures: { value: 97.8, normal: 98.9, impact: 640, per: "failed" },
  cause: cause(
    "missing_neighbour",
    "Mobility",
    "Missing neighbour relation",
    34,
    "Low",
  ),
  severity: "minor",
  trend: drawnSparks.nr06143,
  note: notes.minor,
});

export const BOARD_RANKED: readonly IssueRow[] = [
  nr04122Row,
  nr04151,
  nr04121,
  nr04133,
  nr02913,
  nr03881,
  nr01072,
  nr06143,
];

// The board's issue rows: E6's eight in rank order, with the sparklines D1 draws.
