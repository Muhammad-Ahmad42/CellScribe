import type { AppError } from "@/lib/errors";
import type { WriteOutcome } from "@/lib/store";

import type { ColumnMap } from "../schemas/column-map-schema";
import {
  formulaUpdate,
  type FormulaValues,
  type KpiFormula,
  type KpiFormulaPage,
} from "../schemas/kpi-formula-schema";
import type { SourceRef } from "../services/column-map-service";
import {
  type ColumnMapStore,
  type KpiFormulasStore,
  saveColumnMap,
  saveKpiFormula,
} from "../store/column-map-store";
import { assignmentsOf } from "./column-map-targets";

export type SaveBanner =
  | { kind: "conflict" | "failed" | "forbidden" }
  | { kind: "partial"; parts: string[] };

export type SavePlan = {
  map: ColumnMap | null;
  keys: readonly string[] | null;
  kpis: readonly KpiFormula[];
  formulas: readonly FormulaValues[];
};

export type SaveStores = {
  ref: SourceRef;
  mapStore: ColumnMapStore;
  kpiStore: KpiFormulasStore;
};

type Part = { name: string; outcome: WriteOutcome<ColumnMap | KpiFormulaPage> };

export type SaveResult = {
  parts: Part[];
  savedVersion: number | null;
  failure: AppError | null;
};

export function changedKpis(plan: SavePlan) {
  return plan.kpis.flatMap((kpi, index) => {
    const values = plan.formulas[index];
    const update = values ? formulaUpdate(kpi, values) : null;
    return update ? [{ kpi, update }] : [];
  });
}

export const hasChanges = (plan: SavePlan) =>
  (plan.map !== null && plan.keys !== null) || changedKpis(plan).length > 0;

export async function runSave(
  plan: SavePlan,
  stores: SaveStores,
  mapName: string,
): Promise<SaveResult> {
  const parts: Part[] = [];
  let savedVersion: number | null = null;
  if (plan.map && plan.keys) {
    const body = { columns: assignmentsOf(plan.map, plan.keys) };
    const outcome = await saveColumnMap(stores.mapStore, stores.ref, body);
    parts.push({ name: mapName, outcome });
    if (outcome.ok && outcome.data) savedVersion = outcome.data.version;
  }
  for (const { kpi, update } of changedKpis(plan)) {
    const { workspaceId } = stores.ref;
    const outcome = await saveKpiFormula(
      stores.kpiStore,
      workspaceId,
      kpi,
      update,
    );
    parts.push({ name: kpi.name, outcome });
  }
  const failed = parts.find((part) => !part.outcome.ok)?.outcome;
  const failure = failed && !failed.ok ? failed.error : null;
  return { parts, savedVersion, failure };
}

export function bannerOf(result: SaveResult): SaveBanner | null {
  const { failure, parts } = result;
  if (!failure) return null;
  const saved = parts
    .filter((part) => part.outcome.ok)
    .map((part) => part.name);
  if (saved.length > 0) return { kind: "partial", parts: saved };
  if (failure.kind === "conflict") return { kind: "conflict" };
  if (failure.kind === "permission") return { kind: "forbidden" };
  if (failure.kind === "rate_limited" || failure.kind === "validation")
    return null;
  return { kind: "failed" };
}

const POINTER = /^\/columns\/(\d+)\/target$/;

export function rowErrorsOf(error: AppError | null): Record<number, string> {
  const rows: Record<number, string> = {};
  if (error?.kind !== "validation") return rows;
  for (const [pointer, messages] of Object.entries(error.fields)) {
    const index = POINTER.exec(pointer)?.[1];
    if (index !== undefined && messages[0]) rows[Number(index)] = messages[0];
  }
  return rows;
}
// J8's save (J8 §7): the map's PATCH if changed, one PATCH per changed KPI, then the banner a failure or a partial save shows.
