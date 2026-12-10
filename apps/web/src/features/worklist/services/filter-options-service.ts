import type { BandList, GroupPage, KpiPage } from "../lib/worklist-page-types";
import type { CauseFamilyPage } from "../lib/worklist-types";

export interface FilterOptionsService {
  listGroups(workspaceId: string): Promise<GroupPage>;
  listBands(workspaceId: string): Promise<BandList>;
  listKpis(workspaceId: string): Promise<KpiPage>;
  listCauses(workspaceId: string): Promise<CauseFamilyPage>;
}
// O15's lists of values service (O15 §6): the workspace's groups, bands, KPIs and causes, each read once per visit.
