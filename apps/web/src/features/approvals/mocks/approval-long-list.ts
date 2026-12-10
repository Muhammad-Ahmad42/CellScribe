import type { Approval } from "../schemas/approval-schema";
import { approvalItem, hashOf, target } from "./approval-items";

const KPIS = [
  "PSCell change success",
  "RRC setup success",
  "Call drop rate",
  "Handover success",
  "Downlink throughput",
];

const START = Date.parse("2026-11-17T05:40:00Z");
const STEP_MS = 17 * 60 * 1000;

function seeded(index: number): number {
  const value = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

const hex = (value: number, width: number) =>
  value.toString(16).padStart(width, "0").slice(-width);

function longItem(index: number): Approval {
  const site = 100 + Math.floor(seeded(index) * 800);
  const sector = 1 + (index % 3);
  const cell = `NR_0${site}_${sector}`;
  const kpi = KPIS[index % KPIS.length] ?? "Availability";
  const critical = seeded(index + 1) > 0.6;
  return approvalItem(
    {
      id: `019a9000-${hex(index, 4)}-7000-8000-${hex(index * 7919, 12)}`,
      subject_type: "note",
      title: `${cell} · ${kpi} fell below its normal range`,
      label: cell,
      requested_at: new Date(START + index * STEP_MS).toISOString(),
      why: critical
        ? "Notes on critical issues: the assigned reviewer approves"
        : "Notes on major issues: the assigned reviewer approves",
      approver_label: "Muhammad Aziz",
      target: target("worklist.issue", {
        issueId: `019a9100-${hex(index, 4)}-7000-8000-${hex(index * 104729, 12)}`,
      }),
      content_hash: hashOf(hex(index * 31, 6)),
    },
    {
      severity: critical ? "critical" : "major",
      number_check: { matched: 5, total: 5, held_back: 0 },
    },
  );
}

export const waitingForYouLong: Approval[] = Array.from(
  { length: 80 },
  (_, index) => longItem(index),
);
// Mock only: 80 notes waiting for the Manager, oldest first, from a fixed seed, for "Show more" (E7 §6; no faker is installed).
