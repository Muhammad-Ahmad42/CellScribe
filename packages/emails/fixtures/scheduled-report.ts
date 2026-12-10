import type { ReportIssue, ScheduledReportEmailProps } from "../src/scheduled-report-types.ts";

const NORTH_REGION_ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const REPORT_ID = "019a8c5a-1b32-7c43-8d54-9e65af7b8c90";
const WEB = "https://app.cellscribe.example";

const links = (reportId: string, workspaceId = NORTH_REGION_ID) => ({
  report: `${WEB}/w/${workspaceId}/reports/${reportId}`,
  preferences: `${WEB}/account/notification-preferences?workspace=${workspaceId}`,
});

const transport = (confidencePct: number) => ({ name: "Transport", confidenceWord: "High", confidencePct });

const topFive: readonly ReportIssue[] = [
  { rank: 1, cellName: "NR_0412_2", kpiName: "PSCell change success", value: 51.5, normal: 74.5, unit: "%", impactCount: 4812, impactUnit: "failed", likelyCause: transport(82), severity: "critical" },
  { rank: 2, cellName: "NR_0415_1", kpiName: "Downlink throughput", value: 22, normal: 58, unit: "Mbps", impactCount: 4130, impactUnit: "users", likelyCause: transport(71), severity: "critical" },
  { rank: 3, cellName: "NR_0412_1", kpiName: "PSCell change success", value: 58.2, normal: 75.1, unit: "%", impactCount: 3940, impactUnit: "failed", likelyCause: transport(79), severity: "critical" },
  { rank: 4, cellName: "NR_0413_3", kpiName: "SgNB addition success", value: 88.4, normal: 97.6, unit: "%", impactCount: 2615, impactUnit: "failed", likelyCause: transport(76), severity: "critical" },
  {
    rank: 5,
    cellName: "NR_0291_3",
    kpiName: "Downlink throughput",
    value: 38,
    normal: 61,
    unit: "Mbps",
    impactCount: 3380,
    impactUnit: "users",
    likelyCause: { name: "Capacity", confidenceWord: "Medium", confidencePct: 64 },
    severity: "major",
  },
];

const notEnoughDataRow: ReportIssue = {
  rank: 5,
  cellName: "NR_0107_2",
  kpiName: "Call drop rate",
  value: 2.4,
  normal: 0.9,
  unit: "%",
  impactCount: 1204,
  impactUnit: "drops",
  likelyCause: null,
  severity: "major",
};

const daily: ScheduledReportEmailProps = {
  kind: "daily",
  workspace: { id: NORTH_REGION_ID, name: "North region", timeZone: "Asia/Riyadh" },
  branding: { displayName: "Sample Telecom", hasLogo: true },
  report: { id: REPORT_ID, title: "Daily KPI report · 17 Nov", period: { from: "2026-11-17", to: "2026-11-17" } },
  scope: { cells: "all", kpis: "all" },
  counts: { issues: 31, critical: 4, major: 11, minor: 16, episodes: 2, episodeCells: 32, approvedNotes: 9, pendingNotes: 6 },
  health: { score: 92, cells: { reported: 956, expected: 956 } },
  partial: null,
  topIssues: topFive,
  builtAt: "2026-11-18T03:44:00Z",
  attachments: { formats: ["excel", "pdf"], pdfTheme: "light", overLimit: false },
  schedule: { name: "Daily KPI report", cadence: "daily", atLocal: "07:00" },
  list: { id: "list-optimisation", name: "Optimisation team" },
  recipient: { address: "muhammad.aziz@example.com", member: true },
  links: links(REPORT_ID),
};

const weekly: ScheduledReportEmailProps = {
  ...daily,
  kind: "weekly",
  report: { id: "report-week-46", title: "Weekly KPI report · week 46", period: { from: "2026-11-09", to: "2026-11-15" } },
  counts: { issues: 74, critical: 9, major: 25, minor: 40, episodes: 5, episodeCells: 61, approvedNotes: 31, pendingNotes: 12 },
  health: { score: 90, cells: null },
  builtAt: "2026-11-16T03:44:00Z",
  attachments: { formats: ["excel"], pdfTheme: "light", overLimit: false },
  schedule: { name: "Weekly KPI report", cadence: "weekly", atLocal: "07:00", weekday: "Monday" },
  links: links("report-week-46"),
};

const monthly: ScheduledReportEmailProps = {
  ...daily,
  kind: "monthly",
  report: { id: "report-october", title: "Monthly KPI report · October 2026", period: { from: "2026-10-01", to: "2026-10-31" } },
  counts: { issues: 62, critical: 7, major: 21, minor: 34, episodes: 8, episodeCells: 94, approvedNotes: 48, pendingNotes: 0 },
  health: { score: 91, cells: null },
  builtAt: "2026-11-01T03:44:00Z",
  attachments: { formats: ["pdf"], pdfTheme: "light", overLimit: false },
  schedule: { name: "Monthly KPI report", cadence: "monthly", atLocal: "07:00", monthDay: 1 },
  links: links("report-october"),
};

const onDemand: ScheduledReportEmailProps = {
  ...daily,
  kind: "on_demand",
  report: { id: "report-on-demand", title: "On-demand report · 11 to 17 Nov", period: { from: "2026-11-11", to: "2026-11-17" } },
  scope: { cells: { groups: ["North cluster"] }, kpis: "all" },
  health: { score: 91, cells: null },
  attachments: { formats: ["excel"], pdfTheme: "light", overLimit: false },
  schedule: null,
  list: { id: "list-ran", name: "RAN optimisation" },
  links: links("report-on-demand"),
};

const partialDay: ScheduledReportEmailProps = {
  ...daily,
  report: { id: "report-15-nov", title: "Daily KPI report · 15 Nov", period: { from: "2026-11-15", to: "2026-11-15" } },
  counts: { issues: 27, critical: 3, major: 9, minor: 15, episodes: 1, episodeCells: 14, approvedNotes: 7, pendingNotes: 5 },
  health: { score: 84, cells: { reported: 717, expected: 956 } },
  partial: { kind: "files", loaded: 3, expected: 4 },
  builtAt: "2026-11-16T05:14:00Z",
  links: links("report-15-nov"),
};

const longText = "coastal corridor sites on bands n78 and n41 covering every district of the north and the islands";
const longCell = (index: number): string => `NR_${String(index).padStart(4, "0")}_long_cell_name_for_size_check`.padEnd(40, "x");
const longWorkspace = `North region ${longText} ${longText}`.slice(0, 120);

export const scheduledReportFixtures = {
  daily,
  weekly,
  monthly,
  onDemand,
  partialDay,
  partialWeek: { ...weekly, partial: { kind: "days", partial: 2, days: 7 } },
  excelOnly: { ...daily, attachments: { formats: ["excel"], pdfTheme: "light", overLimit: false } },
  pdfDark: { ...daily, attachments: { formats: ["pdf"], pdfTheme: "dark", overLimit: false } },
  noIssues: {
    ...daily,
    counts: { issues: 0, critical: 0, major: 0, minor: 0, episodes: 0, episodeCells: 0, approvedNotes: 0, pendingNotes: 0 },
    topIssues: [],
  },
  fewIssues: { ...daily, counts: { ...daily.counts, issues: 3, critical: 3, major: 0, minor: 0 }, topIssues: topFive.slice(0, 3) },
  notEnoughData: { ...daily, topIssues: [...topFive.slice(0, 4), notEnoughDataRow] },
  noLogo: { ...daily, branding: { displayName: "Sample Telecom", hasLogo: false } },
  notMember: { ...daily, recipient: { address: "noc.shift@operator.example", member: false } },
  tooLarge: { ...daily, attachments: { formats: ["excel", "pdf"], pdfTheme: "light", overLimit: true } },
  longNames: {
    ...daily,
    workspace: { ...daily.workspace, name: longWorkspace },
    list: { id: "list-long", name: longWorkspace },
    topIssues: topFive.map((issue, index) => ({ ...issue, cellName: longCell(index + 1), kpiName: longCell(index + 11) })),
  },
} satisfies Record<string, ScheduledReportEmailProps>;
// M4 scheduled report fixtures on 17 Nov 2026 in North region: every kind, partial data, files, issues and footer variants.
