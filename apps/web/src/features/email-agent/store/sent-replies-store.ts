import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import { SENT_PAGE_SIZE } from "../lib/sent-replies-query";
import type { SentReply, SentReplyPage } from "../schemas/sent-reply-schema";
import { repliesService } from "../services";
import type { SentFilters } from "../services/replies-service";

export interface SentList {
  items: SentReply[];
  nextCursor: string | null;
  stale: SentReplyPage["stale"];
}

export interface MoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type SentListStore = ResourceStore<SentList>;
export type MoreStore = StoreApi<MoreState>;

export const sentListKey = (workspaceId: string, filters: SentFilters) =>
  [
    "emailAgent.sentReplies",
    workspaceId,
    filters.release ?? "all",
    filters.kind?.join("+") ?? "all",
    filters.day ?? "any",
  ].join(":");

export function createMoreStore(wanted = SENT_PAGE_SIZE): MoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    wanted,
  }));
}

async function readItems(
  workspaceId: string,
  filters: SentFilters,
  wanted: number,
): Promise<SentList> {
  const read = (cursor?: string) =>
    repliesService.listReplies(workspaceId, { ...filters, cursor });
  const first = await read();
  let page = first;
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(page.next_cursor);
    items.push(...page.data);
  }
  return { items, nextCursor: page.next_cursor, stale: first.stale };
}

export function createSentListStore(
  workspaceId: string,
  filters: SentFilters,
  more: MoreStore,
): SentListStore {
  return createResourceStore<SentList>(
    async () => {
      const wanted = Math.max(SENT_PAGE_SIZE, more.getState().wanted);
      const data = await readItems(workspaceId, filters, wanted);
      const { stale } = data;
      const mark = stale && {
        lastArrivedAt: stale.last_file_at,
        expectedBy: stale.usual_at,
      };
      return { data, stale: mark };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: repliesService.subscribe,
    },
  );
}

function join(store: SentListStore, more: MoreStore, page: SentReplyPage) {
  const { resource } = store.getState();
  if (!resource.data) return;
  const items = [...resource.data.items, ...page.data];
  const data = { ...resource.data, items, nextCursor: page.next_cursor };
  store.setState({ resource: { ...resource, data } });
  more.setState({ wanted: items.length });
}

export async function showMoreSent(
  store: SentListStore,
  more: MoreStore,
  workspaceId: string,
  filters: SentFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await repliesService.listReplies(workspaceId, {
      ...filters,
      cursor,
    });
    if (store.getState().resource.loadedAt === before.loadedAt) {
      join(store, more, page);
    } else {
      more.setState({ wanted: before.data.items.length + SENT_PAGE_SIZE });
      await store.getState().refresh();
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}
// The sent replies list of one filter set (F6 §6): its first pages, the next page joined at the foot, and a refresh that keeps the rows.
