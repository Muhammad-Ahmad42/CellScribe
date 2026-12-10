import type { Notification } from "../schemas/notification-schema";

export const NORTH_ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

const ws = { workspaceId: NORTH_ID };

export const noteWaiting: Notification = {
  id: "019a8c3f-1a20-7d3b-9e4c-5f6a7b8c9d01",
  kind: "approval_requested",
  created_at: "2026-11-18T03:41:00Z",
  read_at: null,
  target: {
    nav_id: "worklist.issue",
    params: { ...ws, issueId: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01" },
  },
  subject_state: "open",
  params: { subject_type: "note", label: "NR_0412_2" },
};

export const emailHeld: Notification = {
  id: "019a8c2a-6b31-7c42-8d53-9e6f7a8b9c02",
  kind: "quarantine_held",
  created_at: "2026-11-18T03:12:00Z",
  read_at: null,
  target: {
    nav_id: "emailAgent.quarantine",
    params: ws,
    query: { email: "019a8d41-6a2c-7e15-8b3f-2c9d4e1a7b60" },
  },
  subject_state: "open",
  params: { reason: "sender_not_allowed" },
};

export const reportSent: Notification = {
  id: "019a8c5b-2c43-7d54-9e65-af7b8c9dae03",
  kind: "report_sent",
  created_at: "2026-11-18T04:00:00Z",
  read_at: "2026-11-18T04:30:00Z",
  target: {
    nav_id: "reports.preview",
    params: { ...ws, reportId: "019a8c5a-1b32-7c43-8d54-9e65af7b8c90" },
  },
  subject_state: "open",
  params: { report_kind: "daily", recipient_list_name: "Optimisation team" },
};

export const analysisFinished: Notification = {
  id: "019a8c3b-3d54-7e65-af76-b08c9daebf04",
  kind: "analysis_finished",
  created_at: "2026-11-18T03:38:00Z",
  read_at: "2026-11-18T04:30:00Z",
  target: {
    nav_id: "analyses.results",
    params: { ...ws, runId: "019a8c3a-4e65-7f76-b087-c19daebfc005" },
  },
  subject_state: "open",
  params: { day: "2026-11-17", issue_count: 31 },
};

export const replyArrived: Notification = {
  id: "019a8d07-3c6e-7a92-8f41-5b0e2c7d9a13",
  kind: "approval_requested",
  created_at: "2026-11-18T05:40:00Z",
  read_at: null,
  target: {
    nav_id: "emailAgent.reply",
    params: { ...ws, replyId: "019a8d06-2b5d-7981-8e30-4a9f1b6c8d02" },
  },
  subject_state: "open",
  params: {
    subject_type: "reply",
    label: "Daily KPI reply · Optimisation team",
  },
};

export const chainBroken: Notification = {
  id: "019a8b10-5e76-7f87-8098-a1b2c3d4e5f6",
  kind: "audit_chain_broken",
  created_at: "2026-11-17T15:05:00Z",
  read_at: null,
  target: { nav_id: "settings.auditLog", params: ws },
  subject_state: "open",
  params: { broken_at_seq: 48117 },
};

const serviceHealth = { nav_id: "settings.serviceHealth", params: ws };

export const serviceAlerts: Notification[] = [
  {
    id: "019a8c60-0a11-7b22-8c33-d44e55f66a01",
    kind: "service_alert",
    created_at: "2026-11-18T04:15:00Z",
    read_at: null,
    target: serviceHealth,
    subject_state: "open",
    params: { alert_kind: "report_late", usual_at: "07:00" },
  },
  {
    id: "019a8c60-0a11-7b22-8c33-d44e55f66a02",
    kind: "service_alert",
    created_at: "2026-11-18T03:40:00Z",
    read_at: null,
    target: {
      nav_id: "analyses.dataHealth",
      params: { ...ws, loadId: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7" },
    },
    subject_state: "open",
    params: { alert_kind: "data_health_low", day: "2026-11-17", score: 74 },
  },
  {
    id: "019a8c60-0a11-7b22-8c33-d44e55f66a03",
    kind: "service_alert",
    created_at: "2026-11-18T03:20:00Z",
    read_at: null,
    target: serviceHealth,
    subject_state: "open",
    params: {
      alert_kind: "ai_spend_over",
      spent: 5.62,
      budget: 5,
      currency: "USD",
    },
  },
];
// Mock only: the notification items of O3 §6.2 against the reference morning, in UTC (Asia/Riyadh is UTC+3).
