"use client";

import { useState } from "react";

import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { ServiceHealthWords } from "../lib/service-health-words";
import {
  showMorePast,
  supportAccessSource,
} from "../store/support-grants-store";
import { useSupportAccessRead } from "./use-service-health";

export function useSupportAccess(
  workspaceId: string,
  words: ServiceHealthWords,
) {
  const read = useSupportAccessRead(workspaceId);
  const source = supportAccessSource(workspaceId);
  const store = useScopedStore(source.key, source.create);
  const { show } = useToast();
  const [loadingMore, setLoadingMore] = useState(false);
  const showMore = async (): Promise<void> => {
    setLoadingMore(true);
    const outcome = await showMorePast(store, workspaceId);
    setLoadingMore(false);
    if (outcome.ok) return;
    show({
      tone: "alert",
      message: words.toasts.moreFailed,
      action: { label: words.toasts.retry, onAct: () => void showMore() },
    });
  };
  return { ...read, store, loadingMore, showMore };
}

export type SupportAccessView = ReturnType<typeof useSupportAccess>;
// J21's support access (J21 §4.2): the read, its store for the writes, and "Show more past access" with its failure toast.
