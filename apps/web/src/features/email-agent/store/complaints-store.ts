import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import { COMPLAINTS_PAGE_SIZE } from "../lib/complaints-query";
import type {
  ComplaintListItem,
  ComplaintPage,
} from "../schemas/complaint-schema";
import { complaintsService } from "../services";

export interface ComplaintList {
  items: ComplaintListItem[];
  nextCursor: string | null;
  total: number;
  scope: ComplaintPage["scope"];
  approverLabel: string;
  ruleLabel: string;
}

export interface MoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type ComplaintListStore = ResourceStore<ComplaintList>;
export type MoreStore = StoreApi<MoreState>;

export const complaintListKey = (workspaceId: string) =>
  `emailAgent.complaints:${workspaceId}`;

export function createMoreStore(wanted = COMPLAINTS_PAGE_SIZE): MoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    wanted,
  }));
}

const listOf = (page: ComplaintPage, items: ComplaintListItem[]) => ({
  items,
  nextCursor: page.next_cursor,
  total: page.total,
  scope: page.scope,
  approverLabel: page.approver_label,
  ruleLabel: page.rule_label,
});

async function readItems(workspaceId: string, wanted: number) {
  const read = (cursor?: string) =>
    complaintsService.listComplaints(workspaceId, {
      cursor,
      limit: COMPLAINTS_PAGE_SIZE,
    });
  const first = await read();
  let page = first;
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(page.next_cursor);
    items.push(...page.data);
  }
  return { first, list: listOf(page, items) };
}

export function createComplaintListStore(
  workspaceId: string,
  more: MoreStore,
): ComplaintListStore {
  return createResourceStore<ComplaintList>(
    async () => {
      const wanted = Math.max(COMPLAINTS_PAGE_SIZE, more.getState().wanted);
      const { first, list } = await readItems(workspaceId, wanted);
      const { stale } = first;
      const mark = stale && {
        lastArrivedAt: stale.last_file_at,
        expectedBy: stale.usual_at,
      };
      return { data: list, stale: mark };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: complaintsService.subscribe,
    },
  );
}

export async function showMoreComplaints(
  store: ComplaintListStore,
  more: MoreStore,
  workspaceId: string,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await complaintsService.listComplaints(workspaceId, {
      cursor,
      limit: COMPLAINTS_PAGE_SIZE,
    });
    const { resource } = store.getState();
    if (resource.loadedAt === before.loadedAt && resource.data) {
      const items = [...resource.data.items, ...page.data];
      const data = { ...resource.data, items, nextCursor: page.next_cursor };
      store.setState({ resource: { ...resource, data } });
      more.setState({ wanted: items.length });
    } else {
      more.setState({
        wanted: before.data.items.length + COMPLAINTS_PAGE_SIZE,
      });
      await store.getState().refresh();
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}
// The complaints list store (F8 §6): its pages with the scope and rule, the next page joined at the foot, and a refresh that keeps rows.
