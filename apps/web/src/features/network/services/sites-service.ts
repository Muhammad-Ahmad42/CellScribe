import type { FetchContext, WriteOptions } from "@/lib/store";

import type {
  TopologyImportAccepted,
  TopologyImportPage,
  TopologyRejectPage,
} from "../schemas/sites-import-schema";
import type {
  CellCorrection,
  CellFilters,
  CellNeighbours,
  CellPage,
  CellRow,
  Group,
} from "../schemas/sites-schema";

export interface SitesImportOptions {
  idempotencyKey: string;
  signal?: AbortSignal;
}

export interface SitesService {
  list(
    workspaceId: string,
    filters: CellFilters,
    context?: FetchContext,
  ): Promise<CellPage>;
  groups(workspaceId: string, context?: FetchContext): Promise<Group[]>;
  neighbours(
    workspaceId: string,
    cellId: number,
    context?: FetchContext,
  ): Promise<CellNeighbours>;
  correct(
    workspaceId: string,
    cellId: number,
    change: CellCorrection,
    options: WriteOptions,
  ): Promise<CellRow>;
  importFile(
    workspaceId: string,
    file: File,
    options: SitesImportOptions,
  ): Promise<TopologyImportAccepted>;
  latestImport(workspaceId: string): Promise<TopologyImportPage>;
  rejects(workspaceId: string, importId: string): Promise<TopologyRejectPage>;
}
// J9's service (J9 §6, §7): cells, groups, a cell's neighbours, a correction with If-Match, and J7's import with its skipped rows.
