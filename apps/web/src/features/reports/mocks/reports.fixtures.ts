import type { Report, ReportPage, ReportRead } from "../schemas/report-schema";

export const REPORT_ID = "019a8c5a-1b32-7c43-8d54-9e65af7b8c90";

const CHECKED_AT = "2026-11-18T05:40:00Z";

const latestDaily: Report = {
  id: REPORT_ID,
  title: "Daily KPI report · 17 Nov",
  kind: "daily",
  period: { from: "2026-11-17", to: "2026-11-17" },
  scope: { kind: "all" },
  created_at: "2026-11-18T03:30:00Z",
  built_at: "2026-11-18T03:44:00Z",
  status: "sent",
  sent_at: "2026-11-18T04:00:00Z",
  failed_at: null,
  failure: null,
  approval: null,
  health_score: 92,
  health_reason: null,
  partial: null,
  recipient_list: { name: "Optimisation team" },
  approver_label: null,
  waiting_since: null,
  data_changed_after_sending: false,
  next_due_at: "2026-11-19T04:00:00Z",
  counts: {
    issues: 31,
    critical: 4,
    major: 11,
    minor: 16,
    approved_notes: 9,
    pending_notes: 6,
    episodes: 2,
    episode_cells: 32,
  },
};

const unsent = { sent_at: null, failed_at: null };

export const reportsFixtures = {
  latestDaily,
  built: { ...latestDaily, ...unsent, status: "built" },
  heldForApproval: {
    ...latestDaily,
    ...unsent,
    status: "waiting_for_approval",
    approver_label: "the assigned reviewer",
    waiting_since: "2026-11-18T03:52:00Z",
  },
  generating: { ...latestDaily, ...unsent, status: "generating" },
  sendFailed: {
    ...latestDaily,
    status: "failed",
    sent_at: null,
    failed_at: "2026-11-18T04:05:00Z",
    failure: {
      stage: "delivery",
      at: "2026-11-18T04:05:00Z",
      reason: "The email service didn't accept it.",
    },
  },
  dataChanged: { ...latestDaily, data_changed_after_sending: true },
} satisfies Record<string, Report>;

export function reportPageOf(...data: Report[]): ReportPage {
  return { data, next_cursor: null, stale: null, checked_at: CHECKED_AT };
}

export function reportReadOf(report: Report): ReportRead {
  return {
    ...report,
    checked_at: CHECKED_AT,
    run_id: null,
    load_id: null,
    cells: null,
    branding: { display_name: "CellScribe", logo_url: null },
    sheets: [],
  };
}

export const reportFiles = {
  xlsx: {
    name: "Daily KPI report 17 Nov.xlsx",
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    body: "Demo data: the daily KPI report for 17 Nov.",
  },
  pdf: {
    name: "Daily KPI report 17 Nov.pdf",
    type: "application/pdf",
    body: "Demo data: the daily KPI report for 17 Nov.",
  },
  pdfDark: {
    name: "Daily KPI report 17 Nov (dark).pdf",
    type: "application/pdf",
    body: "Demo data: the daily KPI report for 17 Nov, in the dark look.",
  },
} as const;
// The report fixtures of D1 §6 and E6 §6: the 17 Nov report sent at 07:00, built, held, being built, failed, changed, and two small files.
