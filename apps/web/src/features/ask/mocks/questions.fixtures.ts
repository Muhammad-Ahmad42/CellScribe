import type { Answer, AnswerFact } from "../schemas/question";

export const ISSUE_NR0412 = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";
export const NOTE_NR0412 = "019a8c41-7b22-7c33-8d44-9e55af66b701";
export const LOAD_17_NOV = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";

const DAY_17 = {
  grain: "day",
  from: "2026-11-16T21:00:00Z",
  to: "2026-11-17T21:00:00Z",
} as const;
const NR0412 = { id: 4182, name: "NR_0412_2" };
const bare = { at: null, missing_reason: null };

const facts: AnswerFact[] = [
  {
    id: "kpi_value.Q2hYv7Lk",
    kind: "kpi_value",
    label: "PSCell change success, 17 Nov",
    value: 51.5,
    unit: "%",
    ...bare,
    cell: NR0412,
    period: DAY_17,
    sources: [
      {
        file: "KPI_NR_17Nov.xlsx",
        row: null,
        rows: null,
        load_id: LOAD_17_NOV,
      },
    ],
  },
  {
    id: "baseline.Lm3Rt8Wq",
    kind: "baseline",
    label: "PSCell change success, normal over 28 days",
    value: 74.5,
    unit: "%",
    ...bare,
    cell: NR0412,
    period: {
      grain: "range",
      from: "2026-10-19T21:00:00Z",
      to: "2026-11-16T21:00:00Z",
    },
    sources: [],
  },
  {
    id: "kpi_value.Rx8nT4Wd",
    kind: "kpi_value",
    label: "X2 setup success, 17 Nov",
    value: 90.2,
    unit: "%",
    ...bare,
    cell: NR0412,
    period: DAY_17,
    sources: [
      { file: "kpi_daily_17nov.csv", row: 14220, rows: null, load_id: null },
    ],
  },
  {
    id: "alarm.Ht6Bd2Ka",
    kind: "alarm",
    label: "X2 link alarm raised on site 0412",
    value: null,
    unit: null,
    at: "2026-11-16T22:14:00Z",
    missing_reason: null,
    cell: null,
    period: DAY_17,
    sources: [
      { file: "alarms_17nov.csv", row: 233, rows: null, load_id: null },
    ],
  },
  {
    id: "count.Np5Xc1Ve",
    kind: "count",
    label: "Other cells on ring R-12 with the same drop",
    value: 22,
    unit: "cells",
    ...bare,
    cell: null,
    period: DAY_17,
    sources: [
      { file: "kpi_daily_17nov.csv", row: null, rows: 22, load_id: null },
    ],
  },
];

const step = (kind: Answer["steps"][number]["kind"]) => ({
  kind,
  tool: null,
  detail: null,
  rows: null,
  state: "done" as const,
});

const tool = (
  name: Answer["steps"][number]["tool"],
  detail: string,
  rows: number,
) => ({
  ...step("tool"),
  tool: name,
  detail,
  rows,
});

export const answerIssueNr0412: Answer = {
  id: "019a8e30-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  text: "Why did NR_0412_2 drop on 17 Nov?",
  issue_id: ISSUE_NR0412,
  status: "answered",
  asked_at: "2026-11-18T06:12:00Z",
  understood: {
    cells: [NR0412],
    kpis: [
      {
        code: "pscell_change_sr",
        name: "PSCell change success",
        unit: "%",
        better: "higher",
      },
    ],
    days: ["2026-11-17"],
  },
  steps: [
    step("understood"),
    tool("explain_cell", "NR_0412_2", 1),
    tool("kpi_trend", "4 to 17 Nov", 14),
    tool("neighbour_check", "ring R-12", 23),
    tool("what_changed", "the alarm log", 3),
    step("writing"),
    step("checking"),
  ],
  segments: [
    { text: "PSCell change success on NR_0412_2 fell to " },
    { fact_id: "kpi_value.Q2hYv7Lk" },
    { text: " on 17 Nov, well below its normal " },
    { fact_id: "baseline.Lm3Rt8Wq" },
    { text: ". X2 setup success fell to " },
    { fact_id: "kpi_value.Rx8nT4Wd" },
    {
      text: " in the same hours, and an X2 link alarm has been active on the site since ",
    },
    { fact_id: "alarm.Ht6Bd2Ka" },
    { text: ". " },
    { fact_id: "count.Np5Xc1Ve" },
    {
      text: " other cells on ring R-12 show the same drop, so the shared transport link is the likely cause.",
    },
  ],
  facts,
  number_check: { matched: 5, total: 5, mismatches: [] },
  data_used: [
    "Daily KPI file, 17 Nov",
    "alarm log, 17 Nov",
    "this cell's 8-week normal",
  ],
  not_checked: [
    "Transport counters from the backhaul team; they were not in today's files",
  ],
  confidence: {
    pct: 82,
    word: "High",
    basis: "The leading cause, Transport, at 82%",
  },
  not_enough_data: null,
  facts_only: null,
  citations: [
    {
      kind: "issue",
      id: ISSUE_NR0412,
      cell_name: "NR_0412_2",
      kpi_name: "PSCell change success",
      day: "2026-11-17",
      note: {
        id: NOTE_NR0412,
        version: 3,
        allowed_actions: ["edit"],
        withheld_actions: [],
      },
    },
    { kind: "cell", id: 4182, name: "NR_0412_2" },
  ],
  stale: null,
  partial: null,
  trace_id: null,
};
// Mock only: D11's default answer, answerIssueNr0412 (D11 §6): D4's note text, its five facts and sources, 5 of 5, High · 82%.
