"use client";

import { useMemo } from "react";

import { useCountStore } from "@/lib/counts";
import type { AppError } from "@/lib/errors";

import { APPROVALS_PAGE_SIZE } from "../lib/list-sizes";
import type { Approval, ApprovalDecision } from "../schemas/approval-schema";
import { decide } from "../store/approval-actions";
import { approvalsCountSource } from "../store/approvals-count-store";
import type { ApprovalListStore, ListKey } from "../store/approvals-store";
import { refreshIfOpen, type Refreshable } from "./refresh-if-open";
import { useListStores } from "./use-approval-list";
import { useSummaryStore } from "./use-approvals-summary";
import { useApprovalsWorkspace } from "./use-approvals-workspace";

export type DecisionOutcome = { ok: true } | { ok: false; error: AppError };

export interface DecisionContext {
  workspaceId: string;
  list: ApprovalListStore;
  followers: readonly Refreshable[];
}

const DECIDED: ListKey = {
  view: "decided_today",
  type: null,
  limit: APPROVALS_PAGE_SIZE,
};

const RELOADS = [403, 404, 409, 412];

export async function decideIn(
  { workspaceId, list, followers }: DecisionContext,
  item: Approval,
  body: ApprovalDecision,
): Promise<DecisionOutcome> {
  const outcome = await decide(list, workspaceId, item, body);
  if (!outcome.ok && !RELOADS.includes(outcome.error.status ?? 0)) {
    return outcome;
  }
  followers.forEach(refreshIfOpen);
  if (outcome.ok) return { ok: true };
  await list.getState().refresh();
  return outcome;
}

export function useDecisionContext(key: ListKey): DecisionContext {
  const workspaceId = useApprovalsWorkspace() ?? "";
  const { list } = useListStores(workspaceId || null, key);
  const decided = useListStores(workspaceId || null, DECIDED).list;
  const summary = useSummaryStore(workspaceId || null);
  const count = useCountStore(approvalsCountSource, workspaceId || null);
  return useMemo(
    () => ({ workspaceId, list, followers: [summary, decided, count] }),
    [workspaceId, list, summary, decided, count],
  );
}
// Decides one approval from a list: one request per press, then the summary, Decided today and C1's count follow; 403 to 412 reload.
