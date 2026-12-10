"use client";

import { useEffect } from "react";

import { useLiveEvent } from "@/lib/realtime";
import { useSessionScope } from "@/lib/session";
import { useScopedStore, useShallowStore } from "@/lib/store";
import * as z from "@/lib/zod";

import { createReplyStore, replyStoreKey } from "../store/reply-store";

const idSchema = z.uuid();

function useWorkspaceId(): string | null {
  const scope = useSessionScope();
  if (!scope || !("workspaceId" in scope)) return null;
  const parsed = idSchema.safeParse(scope.workspaceId);
  return parsed.success ? parsed.data : null;
}

const EVENTS = [
  "approval.requested",
  "approval.decided",
  "reply.updated",
  "reset",
] as const;

export function useReply(replyId: string) {
  const workspaceId = useWorkspaceId();
  const store = useScopedStore(
    replyStoreKey(workspaceId ?? "none", replyId),
    () => createReplyStore(workspaceId ?? "", replyId),
  );
  const active = workspaceId !== null;
  useEffect(() => {
    if (!active) return;
    const state = store.getState();
    void (state.resource.status === "idle" ? state.load() : state.refresh());
  }, [active, store]);
  useLiveEvent(EVENTS, (event) => {
    const approvalId = store.getState().resource.data?.approval?.id;
    const ours =
      event.resource_id === replyId || event.resource_id === approvalId;
    if (active && (event.type === "reset" || ours))
      void store.getState().refresh();
  });
  const resource = useShallowStore(store, (state) => state.resource);
  return {
    workspaceId,
    store,
    resource,
    retry: () => void store.getState().refresh(),
  };
}
// Reads one reply for F5 from its store in the workspace's registry, refetched in place on its own approval and reply events.
