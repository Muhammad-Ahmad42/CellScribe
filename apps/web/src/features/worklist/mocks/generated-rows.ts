import type { IssueRow, Severity } from "../lib/worklist-types";
import { cause, notes, row } from "./issue-row-builder";

const KPIS = [
  { kpi: "RRC setup success", unit: "%", normal: 99.1, per: "failed" },
  { kpi: "Handover success", unit: "%", normal: 98.7, per: "failed" },
  { kpi: "Downlink throughput", unit: "Mbps", normal: 54, per: "users" },
  { kpi: "Call drop rate", unit: "%", normal: 0.6, per: "drops" },
  { kpi: "SgNB addition success", unit: "%", normal: 97.4, per: "failed" },
] as const;

const CAUSES = [
  ["uplink_interference", "Interference", "Uplink interference"],
  ["cell_congestion", "Capacity", "Cell congestion"],
  ["missing_neighbour", "Mobility", "Missing neighbour relation"],
] as const;

const APPROVERS = ["RAN optimisation", "Transport team"] as const;

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

const pick = <T>(items: readonly T[], at: number): T =>
  items[Math.floor(at * items.length) % items.length] as T;

const round = (value: number, places: number) =>
  Math.round(value * 10 ** places) / 10 ** places;

function generated(rank: number, next: () => number): IssueRow {
  const severity: Severity = rank <= 16 ? "major" : "minor";
  const spec = pick(KPIS, next());
  const drop =
    (spec.per === "drops" ? -1 : 1) * spec.normal * (0.02 + next() * 0.08);
  const value = round(spec.normal - drop, spec.unit === "Mbps" ? 0 : 1);
  const [code, family, name] = pick(CAUSES, next());
  const pct = Math.round(30 + next() * 40);
  const site = String(100 + Math.floor(next() * 800)).padStart(4, "0");
  return row({
    id: `019a8c3f-${String(rank).padStart(4, "0")}-7a00-8b00-c0d0e0f0a0${String(rank).padStart(2, "0")}`,
    rank,
    cell: `NR_${site}_${1 + Math.floor(next() * 3)}`,
    episode: null,
    kpi: spec.kpi,
    unit: spec.unit,
    figures: {
      value,
      normal: spec.normal,
      impact: Math.round(600 - rank * 15 + next() * 40),
      per: spec.per,
    },
    cause: cause(code, family, name, pct, pct >= 55 ? "Medium" : "Low"),
    severity,
    trend: {
      values: [...Array.from({ length: 13 }, () => spec.normal), value],
      band: {
        low: round(spec.normal * 0.98, 1),
        high: round(spec.normal * 1.02, 1),
      },
      episode_from: null,
    },
    note:
      severity === "minor"
        ? notes.minor
        : notes.waitingFor(pick(APPROVERS, next())),
  });
}

export function generatedRows(): IssueRow[] {
  const next = seeded(17112026);
  return Array.from({ length: 23 }, (_, index) => generated(index + 9, next));
}
// The run's 23 issues after the board's eight (ranks 9 to 31: 8 major, 15 minor), drawn from a fixed seed so every load is the same.
