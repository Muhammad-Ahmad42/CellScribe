import type { Fetched, WriteOptions } from "@/lib/store";

import type {
  ColumnMap,
  ColumnMapUpdate,
  FileLoadAccepted,
  SourceTabs,
  SourceTest,
  SourceTestAccepted,
  TestRejectPage,
} from "../schemas/column-map-schema";
import type {
  KpiFormula,
  KpiFormulaPage,
  KpiFormulaUpdate,
} from "../schemas/kpi-formula-schema";

export type ReadOptions = { signal?: AbortSignal };

export type SourceRef = { workspaceId: string; sourceId: string };

export interface ColumnMapService {
  listSources(workspaceId: string, options?: ReadOptions): Promise<SourceTabs>;
  get(ref: SourceRef, options?: ReadOptions): Promise<Fetched<ColumnMap>>;
  save(
    ref: SourceRef,
    body: ColumnMapUpdate,
    options: WriteOptions,
  ): Promise<Fetched<ColumnMap>>;
  test(
    ref: SourceRef,
    body: ColumnMapUpdate,
    options: WriteOptions,
  ): Promise<SourceTestAccepted>;
  getTest(ref: SourceRef, testId: string): Promise<SourceTest>;
  listRejects(
    ref: SourceRef,
    testId: string,
    cursor: string | null,
  ): Promise<TestRejectPage>;
  listKpis(workspaceId: string, options?: ReadOptions): Promise<KpiFormulaPage>;
  saveKpi(
    workspaceId: string,
    slot: number,
    body: KpiFormulaUpdate,
    options: WriteOptions,
  ): Promise<KpiFormula>;
  reload(
    workspaceId: string,
    fileId: string,
    options: WriteOptions,
  ): Promise<FileLoadAccepted>;
}
// J8's service (J8 §6): the source tabs, a source's column map, its save, a test and its rows, the KPI formulas, and a file loaded again.
