import type { EmailListItem } from "../schemas/emails-schema";
import { email, from, high, low } from "./emails-build";

export type EmailFlags = { p1Tickets: boolean; externalSends: boolean };

const OPERATOR = "operator.example";
const NO_FILES = { attachment_count: 0, unclassified_reason: null } as const;

const waitingAlarm = {
  state: "waiting",
  detail: {
    approver_label: "NOC duty manager",
    waiting_since: "2026-11-18T05:10:00Z",
  },
} as const;

const handedAlarm = {
  state: "handed_over",
  detail: { code: "type_rule" },
} as const;

const waitingRegulator = {
  state: "waiting",
  detail: {
    approver_label: "A manager",
    waiting_since: "2026-11-18T05:00:00Z",
    waiting_for_you: true,
  },
} as const;

const handedRegulator = {
  state: "handed_over",
  detail: { code: "type_rule" },
} as const;

const processing = () =>
  email({
    id: "019a8d2b-2f3a-7b4c-8d5e-6f7a8b9c0d01",
    thread: "019a8d2b-0a1b-7c2d-9e3f-4a5b6c7d8e02",
    received_at: "2026-11-18T05:37:00Z",
    sender: from("NOC shift lead", `noc.shift@${OPERATOR}`),
    subject: "PSCell change success, North cluster, last 7 days",
    email_type: "analysis_request",
    confidence: high(94),
    ...NO_FILES,
    state: "processing",
    detail: { step: "running_tools" },
  });

const failed = () =>
  email({
    id: "019a8d2c-3a4b-7c5d-9e6f-7a8b9c0d1e01",
    thread: "019a8d2c-0a1b-7c2d-9e3f-4a5b6c7d8e03",
    received_at: "2026-11-18T05:20:00Z",
    sender: from("RAN optimisation", `ran.optimisation@${OPERATOR}`),
    subject: "DL throughput on NR_0415_1 since Monday",
    email_type: "analysis_request",
    confidence: high(90),
    ...NO_FILES,
    state: "failed",
    detail: { code: "delivery_failed", at: "2026-11-18T05:31:00Z" },
  });

const handed = () =>
  email({
    id: "019a8d2d-4b5c-7d6e-8f7a-8b9c0d1e2f01",
    thread: "019a8d2d-0a1b-7c2d-9e3f-4a5b6c7d8e05",
    received_at: "2026-11-18T05:15:00Z",
    sender: from("Change management", `change.mgmt@${OPERATOR}`),
    subject: "CR done: tilt change on 12 cells",
    email_type: "change_completed",
    confidence: high(95),
    ...NO_FILES,
    state: "handed_over",
    detail: { code: "type_rule" },
  });

const alarm = ({ p1Tickets }: EmailFlags) =>
  email({
    id: "019a8d2e-5c6d-7e7f-9a8b-9c0d1e2f3a01",
    thread: "019a8d2e-0a1b-7c2d-9e3f-4a5b6c7d8e06",
    received_at: "2026-11-18T05:06:00Z",
    sender: from("NOC fault management", `fm-alerts@${OPERATOR}`),
    subject: "Ring R-12 transport alarm, 23 cells",
    email_type: "alarm_notice",
    confidence: high(93),
    ...NO_FILES,
    ...(p1Tickets ? waitingAlarm : handedAlarm),
  });

const asked = () =>
  email({
    id: "019a8d2f-6d7e-7f8a-8b9c-0d1e2f3a4b01",
    thread: "019a8d2f-0a1b-7c2d-9e3f-4a5b6c7d8e07",
    received_at: "2026-11-18T04:50:00Z",
    sender: from("RAN optimisation", `ran.optimisation@${OPERATOR}`),
    subject: "Can you check the north cluster?",
    email_type: "analysis_request",
    confidence: low(41),
    ...NO_FILES,
    state: "asked_sender",
    detail: { at: "2026-11-18T04:51:00Z" },
  });

const riverside = () =>
  email({
    id: "019a8d1e-3d4e-7f50-8b6c-7d8e9f0a1b23",
    thread: "019a8d30-0a1b-7c2d-9e3f-4a5b6c7d8e08",
    received_at: "2026-11-18T04:05:00Z",
    sender: from("Care team", `care.team@${OPERATOR}`),
    subject: "Fwd: Slow data every evening, Sector 7, Riverside",
    email_type: "complaint",
    confidence: high(88),
    ...NO_FILES,
    state: "waiting",
    detail: {
      approver_label: "Care lead",
      waiting_since: "2026-11-18T04:40:00Z",
    },
  });

const regulator = ({ externalSends }: EmailFlags) =>
  email({
    id: "019a8d10-2c3d-7e4f-8a5b-6c7d8e9f0a12",
    thread: "019a8d31-0a1b-7c2d-9e3f-4a5b6c7d8e09",
    received_at: "2026-11-18T04:05:00Z",
    sender: from("Service Quality Desk", "quality.desk@regulator.example"),
    subject: "North region: service availability for week 46",
    email_type: "management_request",
    confidence: high(96),
    ...NO_FILES,
    ...(externalSends ? waitingRegulator : handedRegulator),
  });

const sentNoc = () =>
  email({
    id: "019a8d32-9a0b-7c1d-9e2f-3a4b5c6d7e01",
    thread: "019a8d32-0a1b-7c2d-9e3f-4a5b6c7d8e0a",
    received_at: "2026-11-18T03:59:00Z",
    sender: from("NOC shift lead", `noc.shift@${OPERATOR}`),
    subject: "NR_0412_2: why did PSCell change success drop?",
    email_type: "analysis_request",
    confidence: high(91),
    ...NO_FILES,
    state: "sent",
    detail: { code: "on_its_own", at: "2026-11-18T04:02:00Z" },
  });

const held = () =>
  email({
    id: "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01",
    thread: "019a8d26-0a1b-7c2d-9e3f-4a5b6c7d8e04",
    received_at: "2026-11-18T03:12:00Z",
    sender: from(null, "billing@unknown-sender.example"),
    subject: "Account statement",
    email_type: "unknown",
    confidence: null,
    unclassified_reason: "held_at_gate",
    attachment_count: 1,
    state: "quarantined",
    detail: { hold_reason: "sender_not_allowed" },
  });

const daily = () =>
  email({
    id: "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01",
    thread: "019a8d20-0a1b-7c2d-9e3f-4a5b6c7d8e01",
    received_at: "2026-11-18T03:12:00Z",
    sender: from("OSS report scheduler", `prs-scheduler@${OPERATOR}`),
    subject: "Daily KPI report, North region",
    email_type: "kpi_report",
    confidence: high(99),
    unclassified_reason: null,
    attachment_count: 4,
    state: "sent",
    detail: { code: "on_its_own", at: "2026-11-18T03:41:00Z" },
  });

export const fixedRows = (flags: EmailFlags): EmailListItem[] => [
  processing(),
  failed(),
  handed(),
  alarm(flags),
  asked(),
  riverside(),
  regulator(flags),
  sentNoc(),
  held(),
  daily(),
];
// Mock only: F2's ten fixed rows of 18 Nov (§6), newest first; the alarm and the regulator's request wait only when their flags are on.
