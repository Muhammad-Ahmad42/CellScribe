import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { FilterList } from "../lib/filters-words";
import type { BandList, GroupPage, KpiPage } from "../lib/worklist-page-types";
import type { CauseFamilyPage } from "../lib/worklist-types";
import { filterOptionsService } from "../services";

export type FilterLists = {
  groups: GroupPage;
  bands: BandList;
  kpis: KpiPage;
  causes: CauseFamilyPage;
};

const READS: {
  [K in FilterList]: (workspaceId: string) => Promise<FilterLists[K]>;
} = {
  groups: (ws) => filterOptionsService.listGroups(ws),
  bands: (ws) => filterOptionsService.listBands(ws),
  kpis: (ws) => filterOptionsService.listKpis(ws),
  causes: (ws) => filterOptionsService.listCauses(ws),
};

export function createFilterListStore<K extends FilterList>(
  workspaceId: string,
  list: K,
): ResourceStore<FilterLists[K]> {
  return createResourceStore(
    async () => ({ data: await READS[list](workspaceId) }),
    { isEmpty: (value) => value.data.length === 0 },
  );
}
// O15's stores (O15 §6): one per list of values, read once per visit and held, each with its own status.
