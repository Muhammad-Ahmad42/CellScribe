import { createStore, type StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import { APPROVALS_LIST_MAX, APPROVALS_PAGE_SIZE } from "../lib/list-sizes";
import type {
  Approval,
  ApprovalRules,
  ApprovalsSummary,
  ApprovalSubjectType,
  ApprovalView,
} from "../schemas/approval-schema";
import { approvalRulesService, approvalsService } from "../services";

export interface ApprovalList {
  items: Approval[];
  nextCursor: string | null;
  checkedAt: string;
}

export interface ListKey {
  view: ApprovalView;
  type: ApprovalSubjectType | null;
  limit: number;
}

export interface MoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type ApprovalListStore = ResourceStore<ApprovalList>;
export type MoreStore = StoreApi<MoreState>;

export const listStoreKey = (workspaceId: string, key: ListKey) =>
  `approvals.list:${workspaceId}:${key.view}:${key.type ?? "all"}:${key.limit}`;
export const summaryStoreKey = (workspaceId: string) =>
  `approvals.summary:${workspaceId}`;
export const rulesStoreKey = (workspaceId: string) =>
  `approvals.rules:${workspaceId}`;

export function createMoreStore(limit = APPROVALS_PAGE_SIZE): MoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    wanted: limit,
  }));
}

async function readItems(
  workspaceId: string,
  key: ListKey,
  wanted: number,
): Promise<ApprovalList> {
  const read = (limit: number, cursor: string | null) =>
    approvalsService.list(workspaceId, {
      view: key.view,
      type: key.type,
      limit: Math.min(limit, APPROVALS_LIST_MAX),
      cursor,
    });
  let page = await read(wanted, null);
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(wanted - items.length, page.next_cursor);
    items.push(...page.data);
  }
  return { items, nextCursor: page.next_cursor, checkedAt: page.checked_at };
}

export function createApprovalListStore(
  workspaceId: string,
  key: ListKey,
  more: MoreStore,
): ApprovalListStore {
  return createResourceStore<ApprovalList>(
    async () => {
      const wanted = Math.max(key.limit, more.getState().wanted);
      return { data: await readItems(workspaceId, key, wanted) };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: approvalsService.subscribe,
    },
  );
}

export function createSummaryStore(
  workspaceId: string,
): ResourceStore<ApprovalsSummary> {
  return createResourceStore<ApprovalsSummary>(
    async () => ({ data: await approvalsService.getSummary(workspaceId) }),
    { isEmpty: () => false, invalidatedBy: approvalsService.subscribe },
  );
}

export function createRulesStore(
  workspaceId: string,
): ResourceStore<ApprovalRules> {
  return createResourceStore<ApprovalRules>(
    async () => ({ data: await approvalRulesService.getRules(workspaceId) }),
    { isEmpty: () => false, invalidatedBy: approvalRulesService.subscribe },
  );
}
// The approvals stores of one workspace in its registry (E7 §5): each tab's list, the summary and the rules, shared by E7, D1 and C1.
