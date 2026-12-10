import type { GroupPage, KpiPage } from "../schemas/choices-schema";
import type { ListsReadOptions } from "./recipient-lists-service";

export interface CatalogueService {
  listGroups(
    workspaceId: string,
    options?: ListsReadOptions,
  ): Promise<GroupPage>;
  listKpis(workspaceId: string, options?: ListsReadOptions): Promise<KpiPage>;
}
// O10's reads of the groups and the KPI catalogue (O10 §6): E2's two endpoints, kept apart as features do not import each other.
