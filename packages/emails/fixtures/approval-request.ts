import type { ApprovalItem, ApprovalRequestEmailProps } from "../src/approval-request-copy.ts";

const WORKSPACE_ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const APP = `https://app.cellscribe.example/w/${WORKSPACE_ID}`;
const at = (time: string, day = 18): string => `2026-11-${String(day)}T${time}:00Z`;

const note: ApprovalItem = {
  id: "019a8d40-0000-7000-8000-000000000001",
  type: "note",
  name: "NR_0412_2",
  label: "NR_0412_2 · PSCell change",
  values: {},
  facts: [
    { label: "issue", value: "NR_0412_2 · PSCell change success fell to 51.5%" },
    { label: "severity", value: "Critical" },
    { label: "impact", value: "4,812 failed of 9,930 attempts" },
    { label: "numberCheck" },
  ],
  check: { matched: 5, total: 5, heldBack: 0 },
  why: "Notes on critical issues: the assigned reviewer approves",
  requestedAt: at("03:40"),
  expiresAt: at("03:40", 19),
  link: `${APP}/issues/019a8c10-4f2e-7a31-9b6d-0c5e8f1a2b41`,
};

const base: ApprovalRequestEmailProps = {
  brand: { name: "Sample Telecom", hasLogo: true },
  workspace: { id: WORKSPACE_ID, name: "North region", timeZone: "Asia/Riyadh" },
  reason: "role_default",
  sentAt: at("03:45"),
  remindedAt: null,
  items: [note],
  approvalsLink: `${APP}/approvals`,
  preferencesLink: `https://app.cellscribe.example/account/notification-preferences?workspace=${WORKSPACE_ID}`,
};

function single(item: ApprovalItem, change: Partial<ApprovalRequestEmailProps> = {}): ApprovalRequestEmailProps {
  return { ...base, reason: "named", sentAt: item.requestedAt, items: [item], ...change };
}

const reply: ApprovalItem = {
  id: "019a8d40-0000-7000-8000-000000000002",
  type: "reply",
  name: "NOC shift lead",
  label: "NOC shift lead",
  values: {},
  facts: [{ label: "email", value: "NR_0412_2: why did PSCell change success drop?" }, { label: "from", value: "NOC shift lead" }, { label: "numberCheck" }],
  check: { matched: 6, total: 6, heldBack: 0 },
  why: "Analysis replies: a reviewer approves first",
  requestedAt: at("04:01"),
  expiresAt: at("04:01", 19),
  link: `${APP}/email-agent/replies/019a8d22-3c4d-7e5f-8061-7c8d9e0f1a11`,
};

const complaint: ApprovalItem = {
  id: "019a8d40-0000-7000-8000-000000000003",
  type: "complaint_reply",
  name: "Sector 7, Riverside",
  label: "Sector 7, Riverside",
  values: { agent: "Sam Example" },
  facts: [{ label: "complaint", value: "Sector 7, Riverside" }, { label: "forwardedBy", value: "Care team" }],
  check: null,
  why: "Complaint replies: the care lead approves",
  requestedAt: at("04:40"),
  expiresAt: at("04:40", 21),
  link: `${APP}/email-agent/replies/019a8d22-3c4d-7e5f-8061-7c8d9e0f1a23`,
};

const report: ApprovalItem = {
  id: "019a8d40-0000-7000-8000-000000000004",
  type: "report",
  name: "Daily KPI report · 17 Nov",
  label: "Daily KPI report · 17 Nov",
  values: { list: "Optimisation team" },
  facts: [
    { label: "report", value: "Daily KPI report · 17 Nov" },
    { label: "sendsTo", value: "Optimisation team" },
    { label: "issuesInIt", value: "31 · 4 critical · 11 major · 16 minor" },
  ],
  check: null,
  why: "Reports held for review: the assigned reviewer approves",
  requestedAt: at("03:52"),
  expiresAt: at("03:52", 19),
  link: `${APP}/reports/019a8c30-2b1d-7e4f-9a6c-1d2e3f4a5b61`,
};

const listChange: ApprovalItem = {
  id: "019a8d40-0000-7000-8000-000000000005",
  type: "recipient_list_change",
  name: "RAN optimisation",
  label: "RAN optimisation",
  values: { proposer: "Ali Example" },
  facts: [
    { label: "list", value: "RAN optimisation" },
    { label: "proposedBy", value: "Ali Example" },
    { label: "adds", value: "1 · Hina Example" },
    { label: "removes", value: "1 · Bilal Ahmed" },
  ],
  check: null,
  why: "Recipient list changes: another workspace admin approves",
  requestedAt: at("05:12"),
  expiresAt: at("05:12", 25),
  link: `${APP}/settings/recipient-lists?change=019a8d35-1a2b-7c3d-8e4f-5a6b7c8d9e01`,
};

const external: ApprovalItem = {
  id: "019a8d40-0000-7000-8000-000000000006",
  type: "external_reply",
  name: "the regulator desk",
  label: "Regulator desk",
  values: {},
  facts: [
    { label: "email", value: "North region: service availability for week 46" },
    { label: "to", value: "quality.desk@regulator.example, outside your company" },
    { label: "attached", value: "North_week46_availability.xlsx" },
    { label: "numberCheck" },
  ],
  check: { matched: 6, total: 6, heldBack: 0 },
  why: "External replies: a manager approves",
  requestedAt: at("05:00"),
  expiresAt: null,
  link: `${APP}/email-agent/replies/019a8d22-3c4d-7e5f-8061-7c8d9e0f1a31`,
};

const pack: ApprovalItem = {
  id: "019a8d40-0000-7000-8000-000000000007",
  type: "compliance_pack",
  name: "week 46",
  label: "Week 46",
  values: {},
  facts: [{ label: "pack", value: "Week 46 · availability and call drops for the regulator" }, { label: "built", value: "12 tables · built 06:45" }],
  check: null,
  why: "Compliance packs: a manager approves before release",
  requestedAt: at("05:25"),
  expiresAt: null,
  link: `${APP}/compliance-packs?pack=019a8d36-4c5d-7e6f-8a9b-0c1d2e3f4a51`,
};

const ticket: ApprovalItem = {
  id: "019a8d40-0000-7000-8000-000000000008",
  type: "ticket",
  name: "ring R-12 transport",
  label: "Ring R-12 transport",
  values: {},
  facts: [{ label: "ticket", value: "ring R-12 transport" }, { label: "affects", value: "23 cells affected" }],
  check: null,
  why: "P1 tickets: a named approver",
  requestedAt: at("05:10"),
  expiresAt: null,
  link: `${APP}/email-agent/emails/019a8d1e-3d4e-7f50-8b6c-7d8e9f0a1b41`,
};

const changeDraft: ApprovalItem = {
  id: "019a8d40-0000-7000-8000-000000000009",
  type: "change_draft",
  name: "NR_0291_3 load balancing",
  label: "NR_0291_3 load balancing",
  values: {},
  facts: [{ label: "change", value: "NR_0291_3 load balancing" }, { label: "from", value: "From the capacity note" }],
  check: null,
  why: "Network changes: the change board",
  requestedAt: at("05:20"),
  expiresAt: null,
  link: `${APP}/change-proposals/019a8d37-5d6e-7f80-9a1b-2c3d4e5f6a71`,
};

const digestNotes: readonly [string, string, number, number, number][] = [
  ["NR_0412_2", "PSCell change", 5, 5, 0],
  ["NR_0388_1", "RRC setup", 3, 4, 1],
  ["NR_0415_1", "DL throughput", 5, 5, 0],
  ["NR_0291_3", "DL throughput", 4, 4, 0],
  ["NR_0416_2", "SgNB addition", 6, 6, 0],
  ["NR_0502_1", "Call setup", 3, 3, 0],
];

const notesDigest: ApprovalItem[] = digestNotes.map(([cell, kpi, matched, total, heldBack], index) => ({
  ...note,
  id: `019a8d41-0000-7000-8000-00000000000${String(index + 1)}`,
  name: cell,
  label: `${cell} · ${kpi}`,
  check: { matched, total, heldBack },
  link: `${APP}/issues/019a8c10-4f2e-7a31-9b6d-0c5e8f1a2b5${String(index + 1)}`,
}));

export const approvalRequestFixtures = {
  noteNr04122: base,
  noteReminder: { ...base, sentAt: at("05:40"), remindedAt: at("05:40") },
  complaintRiverside: single(complaint),
  replyHeld: single(reply),
  reportHeld: single(report),
  listChange: single(listChange, { reason: "workspace_admin" }),
  notesDigest: { ...base, reason: "named", items: notesDigest },
  noLogo: { ...base, brand: { name: "Sample Telecom", hasLogo: false } },
  externalRegulatorDesk: single(external, { reason: "role_default" }),
  packWeek46: single(pack, { reason: "role_default" }),
  ticketRingR12: single(ticket),
  changeDraftNr02913: single(changeDraft, { reason: "role_default" }),
} satisfies Record<string, ApprovalRequestEmailProps>;
// M8 approval request fixtures: a note, its reminder, each other item type, a digest of six notes and no logo.
