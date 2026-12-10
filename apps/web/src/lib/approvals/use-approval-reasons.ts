"use client";

import { useEffect } from "react";

import { useSessionScope } from "@/lib/session";
import { useScopedStore, useShallowStore } from "@/lib/store";

import {
  APPROVAL_REASONS_KEY,
  createApprovalReasonsStore,
} from "./approval-reasons-store";
import {
  type ApprovalReason,
  type ApprovalReasons,
  type ApprovalSubjectType,
  reasonsFor,
} from "./reject-reasons";

export type ReasonsView = {
  reasons: ApprovalReason[] | null;
  catalogue: ApprovalReasons | null;
  failed: boolean;
  retry(): void;
};

function workspaceOf(scope: ReturnType<typeof useSessionScope>): string {
  return scope && "workspaceId" in scope ? scope.workspaceId : "";
}

export function useApprovalReasons(
  type: ApprovalSubjectType,
  enabled = true,
): ReasonsView {
  const workspaceId = workspaceOf(useSessionScope());
  const store = useScopedStore(`${APPROVAL_REASONS_KEY}:${workspaceId}`, () =>
    createApprovalReasonsStore(workspaceId),
  );
  useEffect(() => {
    if (enabled && workspaceId) void store.getState().load();
  }, [enabled, workspaceId, store]);
  const { data, status } = useShallowStore(store, (state) => ({
    data: state.resource.data,
    status: state.resource.status,
  }));
  return {
    reasons: reasonsFor(data, type),
    catalogue: data,
    failed: status === "error",
    retry: () => void store.getState().refresh(),
  };
}
// Reads the reject reasons for one subject type from the workspace's cached catalogue: null while it loads, failed when it could not.
