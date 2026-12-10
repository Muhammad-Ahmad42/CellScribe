"use client";

import { useEffect, useState } from "react";

import { unreadCountSource } from "@/features/account";
import { approvalsCountSource } from "@/features/approvals";
import { type Count, useCountStore } from "@/lib/counts";
import type { ResourceState, ResourceStore } from "@/lib/store";

export const COUNT_STORES = {
  approvals: approvalsCountSource,
  unread: unreadCountSource,
} as const;

type CountStoreName = keyof typeof COUNT_STORES;

const settled = ({ resource }: ResourceState<Count>) =>
  resource.status !== "idle" &&
  resource.status !== "loading" &&
  !resource.refreshing;

export function useCountReads(
  name: CountStoreName,
  workspaceId: string,
): number {
  const store: ResourceStore<Count> = useCountStore(
    COUNT_STORES[name],
    workspaceId,
  );
  const [reads, setReads] = useState(() => (settled(store.getState()) ? 1 : 0));
  useEffect(
    () =>
      store.subscribe((next, previous) => {
        if (settled(next) && !settled(previous)) setReads((count) => count + 1);
      }),
    [store],
  );
  return reads;
}
// Mock only: counts the answers a count store has settled, through the features' exported count sources, so a live refresh shows.
