"use client";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { siteImportSource } from "../store/data-sources-import-store";
import { dataSourcesSource } from "../store/data-sources-store";

export function useDataSources(workspaceId: string) {
  const source = dataSourcesSource(workspaceId);
  const view = useRead(source);
  const store = useScopedStore(source.key, source.create);
  return { ...view, store };
}

export function useSiteImport(workspaceId: string, enabled: boolean) {
  const source = siteImportSource(workspaceId);
  const view = useRead(source, enabled);
  const store = useScopedStore(source.key, source.create);
  return { ...view, refresh: () => void store.getState().refresh() };
}
// J7's reads (J7 §6): the sources page and the last site import, each opened once per visit and refreshed by its live events.
