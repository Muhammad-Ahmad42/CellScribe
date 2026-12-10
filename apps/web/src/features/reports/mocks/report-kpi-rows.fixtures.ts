import type {
  ReportSheetCell,
  ReportSheetRow,
} from "../schemas/report-sheet-schema";

type Severity = "critical" | "major" | "minor";
type NoteState = "approved" | "pending_review" | "none_minor";

export type KpiSheet = {
  id: string;
  title: string;
  unit: string;
  noun: string;
  normal: number;
  low: number;
  severities: readonly Severity[];
};

const crit = (count: number) => Array<Severity>(count).fill("critical");
const major = (count: number) => Array<Severity>(count).fill("major");
const minor = (count: number) => Array<Severity>(count).fill("minor");

export const KPI_SHEETS: readonly KpiSheet[] = [
  {
    id: "pscell-change",
    title: "PSCell change success",
    unit: "%",
    noun: "failed",
    normal: 74.5,
    low: 51.5,
    severities: [...crit(2), ...major(3), ...minor(4)],
  },
  {
    id: "sgnb-addition",
    title: "SgNB addition success",
    unit: "%",
    noun: "failed",
    normal: 96.1,
    low: 88.4,
    severities: [...crit(1), ...major(3), ...minor(2)],
  },
  {
    id: "dl-throughput",
    title: "DL throughput",
    unit: "Mbps",
    noun: "affected users",
    normal: 182,
    low: 96,
    severities: [...crit(1), ...major(2), ...minor(2)],
  },
  {
    id: "rrc-setup",
    title: "RRC setup success",
    unit: "%",
    noun: "failed",
    normal: 99.2,
    low: 97.1,
    severities: [...major(2), ...minor(2)],
  },
  {
    id: "availability",
    title: "Availability",
    unit: "%",
    noun: "outage minutes",
    normal: 99.9,
    low: 98.2,
    severities: [...major(1), ...minor(3)],
  },
  {
    id: "call-drop-rate",
    title: "Call drop rate",
    unit: "%",
    noun: "dropped",
    normal: 0.6,
    low: 1.4,
    severities: minor(3),
  },
];

const CAUSES = ["Transport", "Radio", "Power", "Configuration"] as const;
const WORDS = ["High", "Medium", "High", "Low"] as const;
const PCTS = [82, 64, 77, 41] as const;

export const issueIdOf = (index: number) =>
  `019a8c3e-5f12-7b40-9c1e-${(0x2d7f4a6b8e01 + index).toString(16).padStart(12, "0")}`;

export const cellNameOf = (index: number) =>
  index === 0
    ? "NR_0412_2"
    : `NR_${String(100 + index * 37).padStart(4, "0")}_${(index % 3) + 1}`;

export type KpiIssue = {
  index: number;
  sheet: KpiSheet;
  severity: Severity;
  note: NoteState;
  value: number;
  normal: number;
  cell: string;
};

export function kpiIssues(): KpiIssue[] {
  const issues: KpiIssue[] = [];
  for (const sheet of KPI_SHEETS) {
    sheet.severities.forEach((severity, at) => {
      const index = issues.length;
      const step = sheet.unit === "Mbps" ? 9 : 0.7;
      const first = at === 0 && index === 0;
      const value = first ? sheet.low : sheet.low + at * step;
      issues.push({
        index,
        sheet,
        severity,
        note: "none_minor",
        value: Number(value.toFixed(1)),
        normal: sheet.normal,
        cell: cellNameOf(index),
      });
    });
  }
  const withNotes = issues.filter((issue) => issue.severity !== "minor");
  withNotes.forEach((issue, at) => {
    issue.note = at < 9 ? "approved" : "pending_review";
  });
  return issues;
}

function causeOf(index: number, lacking: boolean): ReportSheetCell {
  if (lacking) return { type: "cause", not_enough_data: true };
  return {
    type: "cause",
    family: CAUSES[index % 4]!,
    confidence_word: WORDS[index % 4]!,
    confidence_pct: PCTS[index % 4]!,
  };
}

function cellsOf(issue: KpiIssue, rank: number): ReportSheetRow["cells"] {
  const { sheet, index } = issue;
  const lacking = index === 8;
  const normal: ReportSheetCell = {
    type: "versus",
    value: issue.value,
    normal: lacking ? null : issue.normal,
    unit: sheet.unit,
    missing_reason: lacking
      ? { code: "not_scored_yet", text: "No normal yet for this cell" }
      : null,
  };
  return {
    rank: { type: "rank", value: rank },
    cell: {
      type: "cell",
      name: lacking ? "NR_0107_2" : issue.cell,
      sub: index % 3 === 0 && !lacking ? "Episode R-12" : "On its own",
    },
    versus: normal,
    impact: {
      type: "count",
      value: index === 0 ? 4812 : 3400 - index * 97,
      noun: sheet.noun,
    },
    cause: causeOf(index, lacking),
    severity: { type: "severity", value: issue.severity },
    note: {
      type: "note",
      state: lacking ? "none_not_enough_data" : issue.note,
    },
  };
}

export const KPI_COLUMNS = [
  { key: "rank", label: "#", type: "rank", align: "start" },
  { key: "cell", label: "Cell", type: "cell", align: "start" },
  { key: "versus", label: "Now vs normal", type: "versus", align: "end" },
  { key: "impact", label: "Impact", type: "count", align: "end" },
  { key: "cause", label: "Likely cause", type: "cause", align: "start" },
  { key: "severity", label: "Severity", type: "severity", align: "start" },
  { key: "note", label: "Note", type: "note", align: "start" },
] as const;

export function kpiRows(sheetId: string): ReportSheetRow[] {
  return kpiIssues()
    .filter((issue) => issue.sheet.id === sheetId)
    .map((issue, at) => ({
      id: `r${at + 1}`,
      issue_id: issueIdOf(issue.index),
      cells: cellsOf(issue, at + 1),
    }));
}
// G2's KPI sheet rows (G2 §4.2): the 31 issues of the 17 Nov run over six KPI sheets, NR_0412_2 first.
