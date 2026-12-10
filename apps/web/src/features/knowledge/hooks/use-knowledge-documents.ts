"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { KnowledgeFilters } from "../schemas/knowledge-schema";
import {
  createKnowledgeListStore,
  createKnowledgeMoreStore,
  knowledgeListKey,
  showMoreDocuments,
} from "../store/knowledge-list-store";

export function useKnowledgeDocuments(
  workspaceId: string,
  filters: KnowledgeFilters,
) {
  const name = knowledgeListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, createKnowledgeMoreStore);
  const list = useScopedStore(name, () =>
    createKnowledgeListStore(workspaceId, filters),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  useLiveEvent(["job.progress", "reset"], () => {
    void list.getState().refresh();
  });
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void list.getState().refresh(),
      showMore: () => void showMoreDocuments(list, more, workspaceId, filters),
    }),
    [list, more, workspaceId, filters],
  );
  return { resource, more: moreState, ...actions };
}

export type KnowledgeDocumentsView = ReturnType<typeof useKnowledgeDocuments>;
// D12's selector hook: the documents of one search and kind, opened once, refreshed when indexing moves on, with "Show more".
