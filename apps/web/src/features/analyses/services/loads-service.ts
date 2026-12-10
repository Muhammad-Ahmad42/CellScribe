import type {
  LoadCellPage,
  LoadHealth,
  RejectPage,
} from "../schemas/load-health-schema";
import type { LoadPage } from "../schemas/load-schema";

export interface ReadOptions {
  signal?: AbortSignal;
}

export interface PageOptions extends ReadOptions {
  cursor?: string;
  limit?: number;
}

export interface CellOptions extends PageOptions {
  find?: string;
}

export interface LoadsService {
  getLatestLoad(workspaceId: string, options?: ReadOptions): Promise<LoadPage>;
  getLoad(
    workspaceId: string,
    loadId: string,
    options?: ReadOptions,
  ): Promise<LoadHealth>;
  listLoadCells(
    workspaceId: string,
    loadId: string,
    options?: CellOptions,
  ): Promise<LoadCellPage>;
  listLoadRejects(
    workspaceId: string,
    loadId: string,
    options?: PageOptions,
  ): Promise<RejectPage>;
  subscribe?(listener: () => void): () => void;
}
// The loads service: the newest load, one load with its files and rejected rows, its cells with findings, and the mock's change signal.
