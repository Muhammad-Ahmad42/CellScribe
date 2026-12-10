import type {
  ChangeCell,
  KpiRef,
  VerificationCell,
  VerificationKpi,
  VerificationResult,
} from "../lib/verification-types";
import { placesOf, round, seeded, spreadOf } from "./verification-seed";

type Figures = {
  before: number | null;
  after: number | null;
  test?: VerificationKpi["test"];
  p: number | null;
  samples: [number, number];
  result: VerificationResult;
};

export function kpiRow(
  kpiRef: KpiRef,
  role: VerificationKpi["role"],
  figures: Figures,
): VerificationKpi {
  const { before, after, p, samples, result } = figures;
  const rate = kpiRef.unit === "%";
  const difference =
    before === null || after === null
      ? null
      : round(after - before, placesOf(kpiRef));
  return {
    kpi: kpiRef,
    kind: rate ? "rate" : "level",
    role,
    before,
    after,
    difference,
    difference_unit: rate ? "points" : kpiRef.unit,
    test: figures.test ?? (rate ? "two_proportion" : "mann_whitney"),
    p_value: p,
    samples: {
      before: samples[0],
      after: samples[1],
      unit: rate ? "attempts" : "hours",
    },
    result,
  };
}

function cellResult(row: VerificationKpi, gain: number): VerificationResult {
  const tolerance = spreadOf(row.kpi) / 2;
  if (gain > tolerance) return "improved";
  if (gain >= -tolerance) return "held";
  return row.result === "worse_beyond_tolerance"
    ? "worse_beyond_tolerance"
    : "worse_within_tolerance";
}

function cellRow(
  row: VerificationKpi,
  cell: ChangeCell,
  random: () => number,
): VerificationCell {
  const base = { cell, kpi_code: row.kpi.code };
  if (row.before === null || row.after === null) {
    return {
      ...base,
      before: null,
      after: null,
      difference: null,
      result: "not_enough_data",
    };
  }
  if (cell.name === "NR_0412_2" && row.kpi.code === "pscell_change_sr") {
    return {
      ...base,
      before: 51.5,
      after: 90.8,
      difference: 39.3,
      result: "improved",
    };
  }
  const places = placesOf(row.kpi);
  const spread = spreadOf(row.kpi);
  const before = round(row.before + (random() - 0.5) * spread * 2, places);
  const shift = row.after - row.before + (random() - 0.5) * spread;
  const after = round(before + shift, places);
  const difference = round(after - before, places);
  const gain = row.kpi.better === "higher" ? difference : -difference;
  return { ...base, before, after, difference, result: cellResult(row, gain) };
}

export function cellRows(
  kpis: VerificationKpi[],
  cells: ChangeCell[],
  seed: number,
): VerificationCell[] {
  const random = seeded(seed);
  return kpis.flatMap((row) => cells.map((cell) => cellRow(row, cell, random)));
}
// Mock only: one KPI row from its two windows' figures, and each cell's row for every KPI, the reference cell as the contract's example.
