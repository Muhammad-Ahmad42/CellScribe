"use client";

import { useEffect } from "react";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  createKnowledgeCitationsStore,
  knowledgeCitationsKey,
} from "../store/knowledge-write-stores";

export function useKnowledgeCitations(workspaceId: string, documentId: string) {
  const store = useScopedStore(
    knowledgeCitationsKey(workspaceId, documentId),
    () => createKnowledgeCitationsStore(workspaceId, documentId),
  );
  useEffect(() => {
    openStore(store);
  }, [store]);
  const resource = useShallowStore(store, (state) => state.resource);
  return { resource, retry: () => void store.getState().refresh() };
}
// D12's citations hook: one document's notes, read when its row opens, with Retry.
