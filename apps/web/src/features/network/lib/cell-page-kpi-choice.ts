import type { CellDetail, CellKpi } from "./cell-page-types";

export function chosenKpi(
  wanted: string | null,
  cell: CellDetail,
  kpis: readonly CellKpi[],
): CellKpi | null {
  const first = cell.open_issues?.[0]?.kpi.code;
  return (
    kpis.find((kpi) => kpi.code === wanted) ??
    kpis.find((kpi) => kpi.code === first) ??
    kpis[0] ??
    null
  );
}
// D5's KPI choice (D5 §7): the one in ?kpi=, else the cell's worst issue's KPI on its latest day, else the first in the catalogue.
