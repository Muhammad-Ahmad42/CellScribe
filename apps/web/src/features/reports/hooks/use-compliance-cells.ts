"use client";

import { useEffect, useState } from "react";

import { useScopedStore, useShallowStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { ComplianceWords } from "../lib/compliance-words";
import {
  createPackCellsStore,
  packCellsKey,
  showMoreCells,
} from "../store/compliance-cells-store";

export function useComplianceCells(
  workspaceId: string,
  packId: string,
  kpi: number | null,
  words: ComplianceWords,
) {
  const store = useScopedStore(packCellsKey(workspaceId, packId, kpi), () =>
    createPackCellsStore(workspaceId, packId, kpi),
  );
  const { show } = useToast();
  const [loadingMore, setLoadingMore] = useState(false);
  useEffect(() => {
    const state = store.getState();
    if (state.resource.status === "idle") void state.load();
  }, [store]);
  const resource = useShallowStore(store, (state) => state.resource);
  const showMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    const failure = await showMoreCells(store, workspaceId, packId);
    setLoadingMore(false);
    if (!failure) return;
    show({
      tone: "alert",
      message: words.errors.moreCells,
      action: { label: words.retry, onAct: () => void showMore() },
    });
  };
  return {
    resource,
    loadingMore,
    showMore: () => void showMore(),
    retry: () => void store.getState().refresh(),
  };
}
// G3's cells for one pack and KPI: the first ten, then ten more at a time; a failed page says so in a toast with Retry.
