import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  ColumnMap,
  ColumnMapUpdate,
  SourceTabs,
} from "../schemas/column-map-schema";
import type {
  KpiFormula,
  KpiFormulaPage,
  KpiFormulaUpdate,
} from "../schemas/kpi-formula-schema";
import { columnMapService } from "../services";
import type { SourceRef } from "../services/column-map-service";

export type ColumnMapStore = ResourceStore<ColumnMap>;
export type KpiFormulasStore = ResourceStore<KpiFormulaPage>;

const EVENTS = ["reset"] as const;

export const sourceTabsSource = (
  workspaceId: string,
): ReadSource<SourceTabs> => ({
  key: `file-formats.sources:${workspaceId}`,
  events: EVENTS,
  create: () =>
    createResourceStore<SourceTabs>(
      async ({ signal }) => ({
        data: await columnMapService.listSources(workspaceId, { signal }),
      }),
      { isEmpty: (answer) => answer.data.length === 0 },
    ),
});

export const columnMapSource = (ref: SourceRef): ReadSource<ColumnMap> => ({
  key: `file-formats.column-map:${ref.workspaceId}:${ref.sourceId}`,
  events: EVENTS,
  create: () =>
    createResourceStore<ColumnMap>(
      ({ signal }) => columnMapService.get(ref, { signal }),
      { isEmpty: (answer) => answer.last_file === null },
    ),
});

export const kpiFormulasSource = (
  workspaceId: string,
): ReadSource<KpiFormulaPage> => ({
  key: `file-formats.kpis:${workspaceId}`,
  events: EVENTS,
  create: () =>
    createResourceStore<KpiFormulaPage>(async ({ signal }) => ({
      data: await columnMapService.listKpis(workspaceId, { signal }),
    })),
});

export function saveColumnMap(
  store: ColumnMapStore,
  ref: SourceRef,
  body: ColumnMapUpdate,
) {
  return store
    .getState()
    .write("save", (options) => columnMapService.save(ref, body, options), {
      body,
    });
}

export function saveKpiFormula(
  store: KpiFormulasStore,
  workspaceId: string,
  kpi: KpiFormula,
  body: KpiFormulaUpdate,
) {
  const call = async (
    options: Parameters<typeof columnMapService.saveKpi>[3],
  ) => {
    const saved = await columnMapService.saveKpi(
      workspaceId,
      kpi.slot,
      body,
      options,
    );
    const page = store.getState().resource.data;
    if (!page) return null;
    const data = page.data.map((each) =>
      each.slot === saved.slot ? saved : each,
    );
    return { data: { ...page, data } };
  };
  const version = `"${kpi.version}"`;
  return store.getState().write(`kpi:${kpi.slot}`, call, { version, body });
}
export const loadFileAgain = (
  workspaceId: string,
  fileId: string,
  idempotencyKey: string,
) =>
  columnMapService.reload(workspaceId, fileId, {
    idempotencyKey,
    ifMatch: null,
  });
// J8's stores: the source tabs, each source's column map and the KPI formulas, read once per visit, with the map's and each KPI's save.
