import type { AgentReplyProps, KpiReport, TopIssue } from "../src/agent-reply-types.ts";
import { analysisRequest, complaintHarbourRoad, complaintHillPark, regulatorDesk, unsafeDraft } from "./agent-reply-letters.ts";

const action = "Check the X2 transport link shared by episode R-12";
const issue = (cell: string, kpi: string, value: number, unit: string, impactCount: number, impactUnit: TopIssue["impactUnit"], confidencePct: number): TopIssue => ({
  cell,
  kpi,
  value,
  unit,
  normal: null,
  impactCount,
  impactUnit,
  causeFamily: "Transport",
  confidencePct,
  actionTitle: action,
  noteState: "approved",
});

const report: KpiReport = {
  summary: {
    kind: "draft",
    blocks: [
      {
        kind: "list",
        items: [
          "NR_0412_2: PSCell change success fell to 51.5% against a normal of 74.5%, with 4,812 failed of 9,930 attempts. Likely cause: Transport (High · 82%).",
          "Network-wide: Transport drop · R-12 on 23 cells on 8 sites, open since 16 Nov; RRC setup dip · Central on 9 cells on 4 sites on 17 Nov.",
          "Since 16 Nov: RRC setup dip · Central is new; Transport drop · R-12 is still open.",
        ],
      },
    ],
  },
  criticalCells: 4,
  episodes: 2,
  topIssues: [
    { ...issue("NR_0412_2", "PSCell change success", 51.5, "%", 4812, "failed", 82), normal: 74.5, noteState: "pending" },
    { ...issue("NR_0415_1", "Downlink throughput", 22, "Mbps", 4130, "users", 71), noteState: "pending" },
    issue("NR_0412_1", "PSCell change success", 58.2, "%", 3940, "failed", 79),
    issue("NR_0413_3", "SgNB addition success", 88.4, "%", 2615, "failed", 76),
  ],
  health: { reported: 956, expected: 956 },
  partial: null,
  dataUsed: ["Daily KPI files, 17 Nov", "each cell's normal"],
  notChecked: ["Busy hour: no hourly data in these files"],
};

const dailyReport: AgentReplyProps = {
  kind: "kpi_report",
  workspaceId: "ws-north",
  workspaceName: "North region",
  subject: "Daily KPI report, North region",
  why: "list",
  listName: "Optimisation team",
  link: "https://app.cellscribe.example/w/ws-north/analyses/run-1117",
  attachments: [{ name: "North_region_daily_KPI_17_Nov_2026.xlsx", bytes: 241_664, mediaType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }],
  report,
};

export const agentReplyFixtures = {
  dailyReport,
  reviewerFirst: { ...dailyReport },
  dailyReportPartial: {
    ...dailyReport,
    report: { ...report, health: { reported: 717, expected: 956 }, partial: { filesLoaded: 3, filesExpected: 4, day: "2026-11-17" } },
  },
  dailyReportFallback: { ...dailyReport, report: { ...report, summary: { kind: "fallback" } } },
  analysisRequest,
  complaintHarbourRoad,
  complaintHillPark,
  unsafeDraft,
  regulatorDesk,
} satisfies Record<string, AgentReplyProps>;
// M6 agent reply fixtures: the daily report and its held, partial and fallback forms, plus the drafted letters.
