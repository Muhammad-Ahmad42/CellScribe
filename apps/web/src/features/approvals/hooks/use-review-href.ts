"use client";

import { useCallback } from "react";

import { canIn, useMe } from "@/lib/session";

import { reviewHref } from "../lib/approval-href";
import type { Approval } from "../schemas/approval-schema";
import { useApprovalsWorkspace } from "./use-approvals-workspace";

export function useReviewHref() {
  const me = useMe();
  const workspaceId = useApprovalsWorkspace();
  return useCallback(
    (item: Approval) =>
      reviewHref(item, workspaceId, (capability) =>
        canIn(me, capability, workspaceId ? { workspaceId } : null),
      ),
    [me, workspaceId],
  );
}
// Gives each approval its Review link in the scope's workspace, checked against the person's view capability for that page.
