import type { DayPeriod } from "./report-format.ts";

export type ReportKind = "daily" | "weekly" | "monthly" | "on_demand";
export type Severity = "critical" | "major" | "minor";
export type ReportFormat = "excel" | "pdf";

export interface ReportIssue {
  rank: number;
  cellName: string;
  kpiName: string;
  value: number;
  normal: number;
  unit: "%" | "Mbps";
  impactCount: number;
  impactUnit: "failed" | "users" | "drops";
  likelyCause: { name: string; confidenceWord: string; confidencePct: number } | null;
  severity: Severity;
}

export interface ReportCounts {
  issues: number;
  critical: number;
  major: number;
  minor: number;
  episodes: number;
  episodeCells: number;
  approvedNotes: number;
  pendingNotes: number;
}

export type ReportScope = { cells: "all" | { groups: readonly string[] } | { count: number }; kpis: "all" | number };

export type ReportPartial = { kind: "files"; loaded: number; expected: number } | { kind: "days"; partial: number; days: number } | null;

export type ReportSchedule =
  | { name: string; cadence: "daily"; atLocal: string }
  | { name: string; cadence: "weekly"; atLocal: string; weekday: string }
  | { name: string; cadence: "monthly"; atLocal: string; monthDay: number };

export interface ScheduledReportEmailProps {
  kind: ReportKind;
  workspace: { id: string; name: string; timeZone: string };
  branding: { displayName: string; hasLogo: boolean };
  report: { id: string; title: string; period: DayPeriod };
  scope: ReportScope;
  counts: ReportCounts;
  health: { score: number; cells: { reported: number; expected: number } | null };
  partial: ReportPartial;
  topIssues: readonly ReportIssue[];
  builtAt: string;
  attachments: { formats: readonly ReportFormat[]; pdfTheme: "light" | "dark"; overLimit: boolean };
  schedule: ReportSchedule | null;
  list: { id: string; name: string };
  recipient: { address: string; member: boolean };
  links: { report: string; preferences: string };
}
// The typed props of the scheduled report email: the report, its counts, top issues, files, schedule, list and links.
