import type {
  TeamWorkload,
  WorkloadRow,
} from "../schemas/team-workload-schema";
import { mayTriage, withheldFor } from "./team-workload-access";
import {
  CHECKED_AT,
  MUHAMMAD,
  OMER,
  PEOPLE,
  SARA,
  UNASSIGNED,
} from "./team-workload-issues.fixtures";
import { heldBy } from "./team-workload-memory";

const HOUR_MS = 60 * 60 * 1000;

export const hoursBefore = (hours: number) =>
  new Date(Date.parse(CHECKED_AT) - hours * HOUR_MS)
    .toISOString()
    .replace(".000Z", "Z");

const APPROVALS: Readonly<Record<string, { count: number; hours: number }>> = {
  [MUHAMMAD.id]: { count: 3, hours: 2 },
};
const NOTES: Readonly<Record<string, number>> = { [OMER.id]: 1 };
const TURNAROUND: Readonly<Record<string, number>> = {
  [SARA.id]: 38,
  [MUHAMMAD.id]: 60,
};
const TOTAL_TURNAROUND = 45;

function longestWait(owner: string): WorkloadRow["longest_wait"] {
  const oldest = heldBy(owner)[0]?.hoursAgo ?? 0;
  const approval = APPROVALS[owner]?.hours ?? 0;
  if (!oldest && !approval) return null;
  return oldest >= approval
    ? { since: hoursBefore(oldest), kind: "issue" }
    : { since: hoursBefore(approval), kind: "approval" };
}

function rowOf(owner: string, noDecisions: boolean): WorkloadRow {
  const person = PEOPLE.find((one) => one.id === owner) ?? null;
  return {
    kind: person ? "person" : "not_assigned",
    person,
    open_issues: heldBy(owner).length,
    notes_waiting: NOTES[owner] ?? 0,
    approvals_waiting: APPROVALS[owner]?.count ?? 0,
    longest_wait: longestWait(owner),
    approval_turnaround_min: noDecisions ? null : (TURNAROUND[owner] ?? null),
  };
}

function build(noDecisions = false): TeamWorkload {
  const rows = [...PEOPLE.map((one) => one.id), UNASSIGNED].map((owner) =>
    rowOf(owner, noDecisions),
  );
  const allowed = mayTriage();
  return {
    rows,
    totals: {
      open_issues: rows.reduce((sum, row) => sum + row.open_issues, 0),
      unassigned_issues: heldBy(UNASSIGNED).length,
      approvals_waiting: 3,
      oldest_approval_since: hoursBefore(2),
      approval_turnaround_min: noDecisions ? null : TOTAL_TURNAROUND,
    },
    window_days: 14,
    partial: null,
    stale: null,
    allowed_actions: allowed ? ["reassign"] : [],
    withheld_actions: allowed ? [] : [withheldFor("reassign")],
    checked_at: CHECKED_AT,
  };
}

function empty(): TeamWorkload {
  const base = build(true);
  return {
    ...base,
    rows: [],
    totals: {
      open_issues: 0,
      unassigned_issues: 0,
      approvals_waiting: 0,
      oldest_approval_since: null,
      approval_turnaround_min: null,
    },
  };
}

export const workloadFixtures = {
  northRegion: () => build(),
  noDecisions: () => build(true),
  empty,
  partial: (): TeamWorkload => ({
    ...build(),
    partial: {
      files_loaded: 3,
      files_expected: 4,
      load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
    },
  }),
  stale: (): TeamWorkload => ({
    ...build(),
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  }),
};
// H2's mock workload (H2 §6): four people and "Not assigned" counted from the issues each holds, 31 open, 3 waiting, 45 min median.
