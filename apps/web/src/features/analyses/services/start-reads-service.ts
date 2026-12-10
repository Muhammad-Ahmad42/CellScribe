import type {
  GroupPage,
  KpiPage,
  LoadDayPage,
} from "../schemas/start-reads-schema";
import type { ReadOptions } from "./loads-service";

export interface LoadDaysService {
  listLoadDays(
    workspaceId: string,
    options?: ReadOptions,
  ): Promise<LoadDayPage>;
}

export interface CatalogueService {
  listGroups(workspaceId: string, options?: ReadOptions): Promise<GroupPage>;
  listKpis(workspaceId: string, options?: ReadOptions): Promise<KpiPage>;
}

export const LOAD_DAYS_LIMIT = 60;
// E2's reads (E2 §6): the loaded days (limit 60), and the catalogue of groups and KPIs.
