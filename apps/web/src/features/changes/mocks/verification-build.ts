import type {
  ChangeDetail,
  FieldResult,
  Verification,
  VerificationKpi,
  VerificationRef,
} from "../lib/verification-types";
import { cellRows } from "./verification-rows";
import { hourlySeries } from "./verification-seed";

const DAY_MS = 24 * 60 * 60 * 1000;
const BEFORE_DAYS = 7;

type Recipe = {
  id: string;
  change: ChangeDetail;
  verdict: Verification["verdict"];
  decidedAt: string;
  kpis: VerificationKpi[];
  confidence: Verification["confidence"];
  seed: number;
  field?: FieldResult | null;
  missingHours?: number[];
};

const WITHIN = ["improved", "held", "worse_within_tolerance"];

function countsOf(kpis: VerificationKpi[]): Verification["counts"] {
  const guards = kpis.filter((row) => row.role === "guard");
  return {
    kpis: kpis.length,
    kpis_not_enough_data: kpis.filter((row) => row.result === "not_enough_data")
      .length,
    guards: guards.length,
    guards_within_tolerance: guards.filter((row) => WITHIN.includes(row.result))
      .length,
    guards_beyond_tolerance: guards.filter(
      (row) => row.result === "worse_beyond_tolerance",
    ).length,
  };
}

export function buildVerification(recipe: Recipe): Verification {
  const { change, kpis, seed } = recipe;
  const done = change.done_at ?? change.registered_at;
  const end = change.after_window_end ?? done;
  const from = new Date(Date.parse(done) - BEFORE_DAYS * DAY_MS).toISOString();
  const hours = {
    before: BEFORE_DAYS * 24,
    after: change.window_days * 24,
    missing: recipe.missingHours,
  };
  const missing = recipe.missingHours?.length ?? 0;
  return {
    id: recipe.id,
    change_id: change.id,
    verdict: recipe.verdict,
    decided_at: recipe.decidedAt,
    latest: true,
    before_range: { from, to: done },
    after_range: { from: done, to: end },
    confidence: recipe.confidence,
    kpis,
    cells: cellRows(kpis, change.cells, seed),
    series: kpis.map((row, index) =>
      hourlySeries(row, from, hours, seed + index * 7),
    ),
    counts: countsOf(kpis),
    field_result: recipe.field ?? null,
    accepted: null,
    partial: missing ? { missing_hours: missing } : null,
    allowed_actions: ["accept", "rerun"],
    withheld_actions: [],
    version: 1,
  };
}

export const refOf = (verification: Verification): VerificationRef => ({
  id: verification.id,
  verdict: verification.verdict,
  decided_at: verification.decided_at,
  accepted: verification.accepted,
});
// Mock only: one verification from its change and KPI rows, with its windows, cell rows, hourly series, counts and marks.
