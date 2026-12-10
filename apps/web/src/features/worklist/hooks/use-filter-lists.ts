"use client";

import type { FilterList } from "../lib/filters-words";
import type { FilterLabels } from "../lib/filter-chips";
import {
  createFilterListStore,
  type FilterLists,
} from "../store/filter-options-store";
import { useWorklistResource } from "./use-worklist-resource";

const NO_EVENTS = [] as const;

export function useFilterList<K extends FilterList>(
  workspaceId: string,
  list: K,
  enabled = true,
) {
  return useWorklistResource<FilterLists[K]>(
    `worklist.filters.${list}`,
    () => createFilterListStore(workspaceId, list),
    NO_EVENTS,
    enabled,
  );
}

export function useFilterLabels(workspaceId: string): FilterLabels {
  const groups = useFilterList(workspaceId, "groups").resource.data;
  const kpis = useFilterList(workspaceId, "kpis").resource.data;
  const causes = useFilterList(workspaceId, "causes").resource.data;
  const allCauses = causes?.data.flatMap((family) => family.causes) ?? [];
  return {
    group: (id) => groups?.data.find((item) => item.id === id)?.name ?? null,
    kpi: (code) => kpis?.data.find((item) => item.code === code)?.name ?? null,
    cause: (code) => allCauses.find((item) => item.code === code)?.name ?? null,
  };
}
// O15's lists of values read through their stores (O15 §6), and the names the chips show for the IDs and codes in the address.
