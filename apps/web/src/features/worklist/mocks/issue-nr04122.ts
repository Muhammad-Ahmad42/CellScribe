import type { Issue, IssueCause } from "../lib/worklist-types";
import { ISSUE_NR04122 } from "./board-rows";
import { RUN_17_NOV } from "./issue-row-builder";

export const NOTE_NR04122 = "019a8c41-7b22-7c33-8d44-9e55af66b701";
export const LOAD_17_NOV = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
export const EPISODE_R12 = "019a8c37-1a2b-7c3d-8e4f-5a6b7c8d9e01";

const causeOf = (
  code: string,
  [family, name, line]: [string, string, string],
  pct: number,
  signature: string | null = null,
): IssueCause => ({
  code,
  family,
  name,
  line,
  confidence_pct: pct,
  confidence_word: pct >= 70 ? "High" : "Low",
  signature_id: signature,
  label: null,
  allowed_actions: ["accept", "reject"],
  withheld_actions: [],
});

const source = (fact: string, file: string, first: number, count = 1) => ({
  fact_id: fact,
  file,
  first_row: first,
  row_count: count,
});

const KPI_FILE = "kpi_daily_17nov.csv";

export const nr04122: Issue = {
  id: ISSUE_NR04122,
  cell: { id: 4182, name: "NR_0412_2", site: "0412", sector: 2, band: "n78" },
  kpi: {
    code: "pscell_change_sr",
    name: "PSCell change success",
    unit: "%",
    better: "higher",
  },
  day: "2026-11-17",
  run: {
    id: RUN_17_NOV,
    kind: "daily",
    day: "2026-11-17",
    state: "done",
    superseded_by: null,
  },
  value: 51.5,
  normal: 74.5,
  band: { low: 71.8, high: 77.2 },
  gap: 23.0,
  lowest_in_days: 90,
  baseline_window_days: 56,
  coverage: { hours: 24, of: 24 },
  partial: null,
  stale: null,
  severity: "critical",
  severity_reason: "Second day below normal on a busy cell",
  impact: {
    failed: { value: 4812, missing_reason: null },
    attempts: { value: 9930, missing_reason: null },
    users: { value: 1760, missing_reason: null },
    attempt_noun: "changes",
    user_note: "5G users kept on LTE only",
  },
  episode: {
    id: EPISODE_R12,
    name: "R-12",
    started_on: "2026-11-16",
    network_wide: true,
    cell_count: 23,
  },
  causes: [
    causeOf(
      "x2_link_fault",
      ["Transport", "X2 link degraded", "Shared with 22 cells on ring R-12"],
      82,
      "019a6f60-3b4c-7d5e-8f60-718293a4b5c6",
    ),
    causeOf(
      "missing_neighbour",
      [
        "Mobility",
        "missing neighbour relation",
        "No change registered on the site in 7 days",
      ],
      14,
    ),
    causeOf(
      "uplink_interference",
      ["Radio", "uplink interference", "Signal quality stayed normal"],
      4,
    ),
  ],
  not_enough_data: null,
  evidence: [
    {
      side: "for",
      text: "X2 setup success on the cell fell to 90.2% from a normal 99.7%, in the same hours",
      sources: [source("kpi_value.Rx8nT4Wd", KPI_FILE, 14220)],
    },
    {
      side: "for",
      text: "An X2 link alarm has been active on site 0412 since 01:14",
      sources: [source("alarm.Ht6Bd2Ka", "alarms_17nov.csv", 233)],
    },
    {
      side: "for",
      text: "22 other cells on ring R-12 dropped in the same hour",
      sources: [source("count.Np5Xc1Ve", KPI_FILE, 14180, 22)],
    },
    {
      side: "against",
      text: "Signal quality stayed normal: SINR 14.2 dB against 14.5 dB usually",
      sources: [source("kpi_value.Sv2kQ9Le", KPI_FILE, 14221)],
    },
    {
      side: "against",
      text: "The LTE anchor cell is healthy: RRC setup success 99.4%",
      sources: [source("kpi_value.Ac7pW3Hn", KPI_FILE, 9812)],
    },
  ],
  signature: {
    id: "019a6f60-3b4c-7d5e-8f60-718293a4b5c6",
    family: "Transport",
    name: "X2 degradation",
    fired_cells_today: 23,
    fired_90d: 4,
    conditions: [
      {
        kpi_name: "PSCell change success",
        condition: "More than 10 points below normal",
        value: 51.5,
        unit: "%",
        met: true,
      },
      {
        kpi_name: "X2 setup success",
        condition: "Below 95%",
        value: 90.2,
        unit: "%",
        met: true,
      },
      {
        kpi_name: "SgNB addition success",
        condition: "Falls in the same hour",
        value: 86.9,
        unit: "%",
        met: true,
      },
    ],
  },
  note_id: NOTE_NR04122,
};
// The reference issue (D4 §4.1, the contract's IssueNr04122): NR_0412_2's PSCell change success on 17 Nov at release V1.
