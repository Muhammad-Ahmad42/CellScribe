import type { RunListItem } from "../schemas/run-list-schema";

const FIRST_SEED_DAY = Date.parse("2026-11-08T00:00:00Z");
const DAY_MS = 86_400_000;
const SEED_DAYS = 54;
const CANCELLED_AT = 3;

const isoDay = (at: number) => new Date(at).toISOString().slice(0, 10);
const morning = (at: number, time: string) =>
  `${isoDay(at + DAY_MS)}T${time}:00Z`;

function seedRow(index: number): RunListItem {
  const at = FIRST_SEED_DAY - index * DAY_MS;
  const cancelled = index === CANCELLED_AT;
  const number = String(index + 1).padStart(4, "0");
  return {
    id: `019a5000-0000-7000-8000-00000000${number}`,
    kind: "daily",
    day: isoDay(at),
    trigger: "schedule",
    scope: { cells: "all", group_name: null, cell_count: 956, kpi_count: null },
    started_at: morning(at, "03:12"),
    finished_at: morning(at, cancelled ? "03:19" : "03:37"),
    state: cancelled ? "cancelled" : "done",
    file_count: 4,
    health_score: cancelled ? 90 : 88 + (index % 7),
    health_missing: null,
    issue_counts: cancelled
      ? null
      : {
          all: 24 + (index % 9),
          critical: 3,
          major: 9,
          minor: 12 + (index % 9),
        },
    issues_missing: cancelled
      ? { code: "stopped_before_ranking", text: "Stopped before ranking" }
      : null,
    superseded_by: null,
    superseded_by_started_at: null,
    partial: null,
  };
}

export const seededRuns: readonly RunListItem[] = Array.from(
  { length: SEED_DAYS },
  (_, index) => seedRow(index),
);
// Mock only: E1's older daily runs from 8 Nov back, one of them cancelled, so the list holds 60 runs and pages.
