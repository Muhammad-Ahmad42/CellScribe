import type { Severity } from "../lib/worklist-types";
import type { WorklistIssueRow } from "../lib/worklist-page-types";
import { cause } from "./issue-row-builder";
import { issueRow, type KPIS } from "./worklist-page-rows";

const SPECS = [
  { kpi: "rrc", normal: 99.1, per: "failed" },
  { kpi: "ho", normal: 98.7, per: "failed" },
  { kpi: "dl", normal: 54, per: "users" },
  { kpi: "drop", normal: 0.6, per: "drops" },
  { kpi: "sgnb", normal: 97.4, per: "failed" },
  { kpi: "pscell", normal: 74.5, per: "failed" },
] as const satisfies readonly {
  kpi: keyof typeof KPIS;
  normal: number;
  per: string;
}[];

const CAUSES = [
  ["uplink_interference", "Interference", "Uplink interference"],
  ["cell_congestion", "Capacity", "Cell congestion"],
  ["missing_neighbour", "Mobility", "Missing neighbour relation"],
  ["x2_link_fault", "Transport", "X2 link degraded"],
] as const;

const BANDS = ["n78", "n78", "n41", "n28"] as const;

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

const severityAt = (rank: number): Severity =>
  rank <= 10 ? "critical" : rank <= 60 ? "major" : "minor";

function generated(rank: number, next: () => number): WorklistIssueRow {
  const spec = pick(SPECS, next());
  const sign = spec.per === "drops" ? -1 : 1;
  const drop = sign * spec.normal * (0.02 + next() * 0.08);
  const value = round(spec.normal - drop, spec.kpi === "dl" ? 0 : 1);
  const [code, family, name] = pick(CAUSES, next());
  const pct = Math.round(30 + next() * 55);
  const word = pct >= 70 ? "High" : pct >= 50 ? "Medium" : "Low";
  const site = String(100 + Math.floor(next() * 800)).padStart(4, "0");
  const id = `019a8c3f-${String(rank).padStart(4, "0")}-7a00-8b00-c0d0e0f0${String(rank).padStart(4, "0")}`;
  return issueRow({
    id,
    rank,
    cell: `NR_${site}_${1 + Math.floor(next() * 3)}`,
    band: pick(BANDS, next()),
    kpi: spec.kpi,
    value,
    normal: spec.normal,
    impact: Math.round(620 - rank * 1.9),
    unit: spec.per,
    cause: cause(code, family, name, pct, word),
    severity: severityAt(rank),
    trend: {
      values: [...Array.from({ length: 13 }, () => spec.normal), value],
      band: {
        low: round(spec.normal * 0.98, 1),
        high: round(spec.normal * 1.02, 1),
      },
      episode_from: null,
    },
  });
}

export function generatedWorklist(): WorklistIssueRow[] {
  const next = seeded(17112026);
  return Array.from({ length: 305 }, (_, index) => generated(index + 8, next));
}
// Mock only: the day's 305 issues after the board's seven (ranks 8 to 312), drawn from a fixed seed so every load is the same.
