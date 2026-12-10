import type { WriteOptions } from "@/lib/store";

import type { VisitsFilters } from "../schemas/visits-filters";
import type {
  CellMatches,
  ChangeOptions,
  TestPlanList,
  TestPointList,
  Visit,
  VisitCreate,
  VisitPage,
  VisitPeople,
} from "../schemas/visits-schema";

type Read = { signal?: AbortSignal };

export interface VisitsService {
  list(workspaceId: string, filters: VisitsFilters, read?: Read): Promise<VisitPage>;
  plan(workspaceId: string, body: VisitCreate, options: WriteOptions): Promise<Visit>;
  assign(
    workspaceId: string,
    visitId: string,
    assigneeId: string,
    options: WriteOptions,
  ): Promise<Visit>;
  people(workspaceId: string, read?: Read): Promise<VisitPeople>;
  plans(workspaceId: string, read?: Read): Promise<TestPlanList>;
  changes(workspaceId: string, read?: Read): Promise<ChangeOptions>;
  points(
    workspaceId: string,
    changeId: string,
    cells: readonly number[],
    read?: Read,
  ): Promise<TestPointList>;
  searchCells(workspaceId: string, query: string, read?: Read): Promise<CellMatches>;
  subscribe?(listener: () => void): () => void;
}
// The visits service (K13 §6, §7): a day of visits, plan and assign, and the choices the plan form reads.
