"use client";

import { useStore } from "zustand";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import type { SourceTab } from "../schemas/column-map-schema";
import {
  columnMapSource,
  kpiFormulasSource,
  sourceTabsSource,
} from "../store/column-map-store";
import { createMappingTestStore } from "../store/column-map-test-store";

const arrived = (tab: SourceTab) =>
  tab.last_file ? Date.parse(tab.last_file.received_at) : -Infinity;

export function newestSource(tabs: readonly SourceTab[]): string | null {
  const sorted = [...tabs].sort((a, b) => arrived(b) - arrived(a));
  return sorted[0]?.id ?? null;
}

export function useSourceTabs(workspaceId: string, chosen: string | null) {
  const read = useRead(sourceTabsSource(workspaceId));
  const tabs = read.resource.data?.data ?? [];
  const known = tabs.some((tab) => tab.id === chosen);
  const sourceId = known ? chosen : newestSource(tabs);
  return { ...read, tabs, sourceId };
}

export function useColumnMap(workspaceId: string, sourceId: string) {
  const ref = { workspaceId, sourceId };
  const source = columnMapSource(ref);
  const read = useRead(source);
  const store = useScopedStore(source.key, source.create);
  const testStore = useScopedStore(`${source.key}:test`, () =>
    createMappingTestStore(ref),
  );
  return { ...read, ref, store, testStore };
}

export function useKpiFormulas(workspaceId: string) {
  const source = kpiFormulasSource(workspaceId);
  const read = useRead(source);
  const store = useScopedStore(source.key, source.create);
  return { ...read, store };
}

export function useMappingTestState(
  store: ReturnType<typeof useColumnMap>["testStore"],
) {
  const test = useStore(store, (state) => state.test);
  const starting = useStore(store, (state) => state.starting);
  const rejects = useStore(store, (state) => state.rejects);
  return { test, starting, rejects };
}
// J8's reads (J8 §6): the source tabs and the one shown, that source's map and its test, and the workspace's KPI formulas.
