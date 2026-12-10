import type { WriteOptions } from "@/lib/store";

import type {
  CellMatch,
  ChangePage,
  ChangeRegistered,
  ChangeCreate,
  ChangesFilters,
  ChangesKpiPage,
} from "../schemas/changes-schema";

export interface ChangesReadOptions {
  signal?: AbortSignal;
}

export interface ChangesService {
  listChanges(
    workspaceId: string,
    filters: ChangesFilters,
    options?: ChangesReadOptions,
  ): Promise<ChangePage>;
  registerChange(
    workspaceId: string,
    body: ChangeCreate,
    options: WriteOptions,
  ): Promise<ChangeRegistered>;
  searchCells(
    workspaceId: string,
    query: string,
    options?: ChangesReadOptions,
  ): Promise<CellMatch[]>;
  listKpis(
    workspaceId: string,
    options?: ChangesReadOptions,
  ): Promise<ChangesKpiPage>;
  subscribe?(listener: () => void): () => void;
}
// The changes service (D9 §6): a page of changes by verdict, the register, the cell search and the KPI catalogue.
