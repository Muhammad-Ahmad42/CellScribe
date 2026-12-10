import type {
  AuditActor,
  AuditEntry,
  AuditKind,
  AuditTarget,
} from "../schemas/audit-schema";
import {
  actors,
  AUDIT_LAST_SEQ,
  entryIdOf,
  seeded,
  targets,
} from "./audit-hashes";

type Row = [string, AuditActor, AuditKind, string, AuditTarget | null];

const MORNING: readonly Row[] = [
  [
    "03:12:03",
    actors.system,
    "input_file",
    "Received KPI_NR_17Nov.xlsx by email",
    targets.nrFile,
  ],
  [
    "03:12:41",
    actors.system,
    "step",
    "Checked and loaded KPI_NR_17Nov.xlsx",
    targets.nrFile,
  ],
  [
    "03:14:10",
    actors.system,
    "input_file",
    "Received KPI_LTE_17Nov.xlsx by email",
    targets.lteFile,
  ],
  ["03:15:02", actors.member, "step", "Ran today's analysis", targets.analysis],
  [
    "03:38:20",
    actors.system,
    "step",
    "Finished today's analysis with 31 issues",
    targets.analysis,
  ],
  [
    "03:38:24",
    actors.system,
    "rules_and_models",
    "Used rules-2026.11.2 and the normal bands",
    targets.analysis,
  ],
  [
    "03:40:00",
    actors.agent,
    "input_file",
    "Email received and stored",
    targets.dailyReport,
  ],
  ["03:40:05", actors.agent, "step", "Gate checks passed", targets.dailyReport],
  ["03:40:12", actors.agent, "step", "Email classified", targets.dailyReport],
  ["03:40:20", actors.agent, "step", "Tools planned", targets.dailyReport],
  [
    "03:40:41",
    actors.agent,
    "prompt_and_output",
    "Reply drafted",
    targets.dailyReport,
  ],
  [
    "03:40:44",
    actors.agent,
    "step",
    "12 of 12 figures checked",
    targets.dailyReport,
  ],
  [
    "03:41:00",
    actors.agent,
    "approval",
    "Approval decided",
    targets.dailyReport,
  ],
  [
    "03:41:06",
    actors.agent,
    "step",
    "Sent the reply to Optimisation team",
    targets.dailyReport,
  ],
  [
    "03:41:09",
    actors.agent,
    "step",
    "Audit record sealed",
    targets.dailyReport,
  ],
  [
    "03:52:15",
    actors.system,
    "prompt_and_output",
    "Wrote the note on NR_0412_2",
    targets.issue,
  ],
  [
    "04:05:33",
    actors.member,
    "approval",
    "Approved the note on NR_0412_2",
    targets.issue,
  ],
  [
    "04:07:10",
    actors.member,
    "approval",
    "Rejected the note on NR_0921_3",
    targets.otherIssue,
  ],
  [
    "04:20:00",
    actors.member,
    "admin",
    "Changed the email agent's release rule",
    targets.emailAgent,
  ],
  [
    "05:10:00",
    actors.member,
    "support",
    "Granted support access to Daniel Reyes",
    targets.support,
  ],
  [
    "05:12:30",
    actors.support,
    "support",
    "Read issues as support",
    targets.issue,
  ],
  [
    "05:13:02",
    actors.support,
    "support",
    "Read the note on NR_0412_2 as support",
    targets.issue,
  ],
  [
    "05:36:12",
    actors.system,
    "admin",
    "Removed prompt and output text older than 90 days",
    null,
  ],
  [
    "05:36:40",
    actors.member,
    "admin",
    "Changed the daily report schedule",
    targets.schedules,
  ],
];

const millis = (seq: number) => String((seq * 37) % 1000).padStart(3, "0");

function entryOf([time, actor, kind, label, target]: Row, index: number) {
  const seq = AUDIT_LAST_SEQ - MORNING.length + 1 + index;
  const at = `2026-11-18T${time}.${millis(seq)}Z`;
  return { id: entryIdOf(seq), at, label, seq, actor, kind, target };
}

const referenceMorning: AuditEntry[] = MORNING.map(entryOf).reverse();

const KINDS: readonly AuditKind[] = [
  "input_file",
  "step",
  "rules_and_models",
  "prompt_and_output",
  "approval",
  "admin",
];

const LONG_STEP_MS = 288 * 60 * 1000;
const LONG_START = Date.parse("2026-11-18T03:12:03.000Z");

function longEntry(index: number): AuditEntry {
  const seq = AUDIT_LAST_SEQ - referenceMorning.length - index;
  const kind = KINDS[Math.floor(seeded(index) * KINDS.length)] ?? "step";
  const actor = kind === "approval" ? actors.member : actors.system;
  const at = new Date(LONG_START - (index + 1) * LONG_STEP_MS).toISOString();
  const site = String(100 + Math.floor(seeded(index + 3) * 800)).padStart(
    4,
    "0",
  );
  const cell = `NR_${site}_${1 + (index % 3)}`;
  const label = `${kind === "approval" ? "Approved" : "Wrote"} the note on ${cell}`;
  const target = { label: cell, nav: null };
  return { id: entryIdOf(seq), at, label, seq, actor, kind, target };
}

const agentRun = referenceMorning.filter(
  (entry) => entry.actor?.kind === "agent",
);

export const auditFixtures = {
  referenceMorning,
  agentRun,
  long: [
    ...referenceMorning,
    ...Array.from({ length: 500 - referenceMorning.length }, (_, index) =>
      longEntry(index),
    ),
  ],
  empty: [] as AuditEntry[],
};

export const AUDIT_RUN_LABEL = "Email agent · Daily KPI report, 18 Nov";
// Mock only: J14's events (J14 §6): the reference morning (24, seq 48,213 to 48,236), the agent's run (9), 500 for long, and none.
