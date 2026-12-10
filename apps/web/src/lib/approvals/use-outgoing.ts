"use client";

import { useEffect } from "react";

import type { AppError } from "@/lib/errors";
import { useSessionScope } from "@/lib/session";
import { useScopedStore, useShallowStore } from "@/lib/store";

import { createOutgoingStore, outgoingStoreKey } from "./outgoing-store";
import type { OutgoingMessage } from "./schemas/outgoing-schema";

export type OutgoingView = {
  message: OutgoingMessage | null;
  loading: boolean;
  error: AppError | null;
  retry(): void;
  reread(): void;
};

function workspaceOf(scope: ReturnType<typeof useSessionScope>): string {
  return scope && "workspaceId" in scope ? scope.workspaceId : "";
}

export function useOutgoing(approvalId: string): OutgoingView {
  const workspaceId = workspaceOf(useSessionScope());
  const store = useScopedStore(outgoingStoreKey(workspaceId, approvalId), () =>
    createOutgoingStore(workspaceId, approvalId),
  );
  useEffect(() => {
    if (!workspaceId) return;
    store.getState().reset();
    void store.getState().load();
  }, [store, workspaceId]);
  const { data, status, error } = useShallowStore(store, (state) => ({
    data: state.resource.data,
    status: state.resource.status,
    error: state.resource.error,
  }));
  return {
    message: data,
    loading: data === null && status !== "error",
    error: status === "error" && data === null ? error : null,
    retry: () => {
      store.getState().reset();
      void store.getState().load();
    },
    reread: () => void store.getState().refresh(),
  };
}
// Reads the message an approval is about to send, afresh each time O6 opens: loading, the message, or the error to retry.
