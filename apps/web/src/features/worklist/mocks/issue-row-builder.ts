import type {
  IssueRow,
  LikelyCause,
  Severity,
  Spark,
} from "../lib/worklist-types";

export const RUN_17_NOV = "019a8c3a-4e65-7f76-b087-c19daebfc005";

export const R12_SPARK: Spark = {
  values: [
    74.2, 75.0, 74.6, 73.9, 74.8, 75.3, 74.4, 74.9, 73.8, 74.7, 75.1, 74.5,
    63.8, 51.5,
  ],
  band: { low: 71.8, high: 77.2 },
  episode_from: "2026-11-16",
};

export function cause(
  code: string,
  family: string,
  name: string,
  pct: number,
  word: string,
): LikelyCause {
  return {
    code,
    family,
    name,
    confidence_pct: pct,
    confidence_word: word,
    allowed_actions: ["accept", "reject"],
    withheld_actions: [],
  };
}

type Figures = {
  value: number | null;
  normal: number | null;
  impact: number;
  per: IssueRow["impact_unit"];
};

export type RowSpec = {
  id: string;
  rank: number;
  cell: string;
  episode: string | null;
  kpi: string;
  unit: string;
  figures: Figures;
  cause: LikelyCause | null;
  severity: Severity;
  trend: Spark;
  note: IssueRow["note"];
};

export function row(spec: RowSpec): IssueRow {
  return {
    id: spec.id,
    rank: spec.rank,
    cell_name: spec.cell,
    episode_name: spec.episode,
    kpi_name: spec.kpi,
    unit: spec.unit,
    value: spec.figures.value,
    normal: spec.figures.normal,
    missing_reason: null,
    impact_count: spec.figures.impact,
    impact_unit: spec.figures.per,
    likely_cause: spec.cause,
    severity: spec.severity,
    trend: spec.trend,
    note: spec.note,
  };
}

type NoteMark = IssueRow["note"];

const quiet = { none_reason: null, figure_held: false } as const;

const forYou: NoteMark = {
  ...quiet,
  state: "waiting",
  approver_name: "Muhammad Aziz",
  waiting_for_you: true,
};

const approved: NoteMark = {
  ...quiet,
  state: "approved",
  approver_name: null,
  waiting_for_you: false,
};

const none = (reason: "not_enough_data" | "minor"): NoteMark => ({
  state: "none",
  none_reason: reason,
  approver_name: null,
  waiting_for_you: false,
  figure_held: false,
});

const waitingFor = (approver: string, held = false): NoteMark => ({
  ...quiet,
  state: "waiting",
  approver_name: approver,
  waiting_for_you: false,
  figure_held: held,
});

export const notes = {
  forYou,
  approved,
  noData: none("not_enough_data"),
  minor: none("minor"),
  waitingFor,
};
// Builders for the worklist's issue row fixtures: the run's ID, the R-12 trend, a likely cause, a row and the note states.
