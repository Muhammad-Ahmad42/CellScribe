import type { Verification } from "./verification-types";

export function chosenKpi(
  verification: Verification | null,
  wanted: string | null,
): string | null {
  if (!verification) return null;
  const { kpis } = verification;
  const named = kpis.find((row) => row.kpi.code === wanted);
  const target = kpis.find((row) => row.role === "target");
  return (named ?? target ?? kpis[0])?.kpi.code ?? null;
}
// The KPI the page shows: the one in ?kpi= if the verdict has it, else the KPI the change should improve, else the first.
