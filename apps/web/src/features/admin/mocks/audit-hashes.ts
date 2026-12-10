import type { AuditActor, AuditTarget } from "../schemas/audit-schema";

export const AUDIT_NORTH = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
export const AUDIT_MEMBER_ID = "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60";
export const AUDIT_SUPPORT_ID = "019a6f50-3a1b-7c2d-8e3f-4a5b6c7d8e01";
export const AUDIT_RUN_ID = "019b8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
export const AUDIT_EMAIL_ID = "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
export const AUDIT_ISSUE_ID = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";
export const AUDIT_ANALYSIS_ID = "019a8c3a-4e65-7f76-b087-c19daebfc005";
export const AUDIT_LAST_SEQ = 48236;

export function seeded(index: number): number {
  const value = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

const hex = (value: number, width: number) =>
  Math.floor(value).toString(16).padStart(width, "0").slice(-width);

export function hashOf(seed: number): string {
  return Array.from({ length: 8 }, (_, index) =>
    hex(seeded(seed * 8 + index) * 2 ** 32, 8),
  ).join("");
}

export const entryIdOf = (seq: number) =>
  `019a9e00-0000-7000-8000-${hex(seq, 12)}`;

export const actors = {
  member: {
    kind: "person",
    id: AUDIT_MEMBER_ID,
    label: "Muhammad Aziz",
    team_label: null,
  },
  agent: {
    kind: "agent",
    id: AUDIT_RUN_ID,
    label: "Email agent",
    team_label: null,
  },
  system: { kind: "system", id: null, label: "CellScribe", team_label: null },
  support: {
    kind: "support",
    id: AUDIT_SUPPORT_ID,
    label: "Daniel Reyes",
    team_label: "CellScribe support",
  },
} satisfies Record<string, AuditActor>;

const ws = { workspaceId: AUDIT_NORTH };

export const targets = {
  nrFile: { label: "KPI_NR_17Nov.xlsx", nav: null },
  lteFile: { label: "KPI_LTE_17Nov.xlsx", nav: null },
  analysis: {
    label: "Analysis · 17 Nov",
    nav: {
      nav_id: "analyses.results",
      params: { ...ws, runId: AUDIT_ANALYSIS_ID },
    },
  },
  dailyReport: {
    label: "Daily KPI report · 18 Nov",
    nav: {
      nav_id: "emailAgent.emailRun",
      params: { ...ws, emailId: AUDIT_EMAIL_ID },
    },
  },
  issue: {
    label: "NR_0412_2",
    nav: {
      nav_id: "worklist.issue",
      params: { ...ws, issueId: AUDIT_ISSUE_ID },
    },
  },
  otherIssue: { label: "NR_0921_3", nav: null },
  emailAgent: {
    label: "Email agent settings",
    nav: { nav_id: "settings.emailAgent", params: ws },
  },
  support: {
    label: "Support access",
    nav: { nav_id: "settings.serviceHealth", params: ws },
  },
  schedules: {
    label: "Daily report schedule",
    nav: { nav_id: "settings.schedules", params: ws },
  },
} satisfies Record<string, AuditTarget>;
// Mock only: J14's fixture IDs (copied, never imported from other features, P39), seeded hashes, and the actors and targets events use.
