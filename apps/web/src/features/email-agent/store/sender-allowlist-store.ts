import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  SenderEntry,
  SenderEntryCreate,
  SenderEntryPage,
} from "../schemas/sender-entry-schema";
import { senderAllowlistService as service } from "../services";
import { SENDERS_PAGE_SIZE } from "../services/sender-allowlist-service";

export interface SenderList {
  items: SenderEntry[];
  nextCursor: string | null;
  withheld: SenderEntryPage["withheld_actions"];
}

export interface MoreState {
  wanted: number;
  status: "idle" | "loading" | "error";
  error: AppError | null;
}

export type SenderStore = ResourceStore<SenderList>;

const mores = new Map<string, StoreApi<MoreState>>();

export function moreStoreOf(workspaceId: string): StoreApi<MoreState> {
  const held = mores.get(workspaceId);
  if (held) return held;
  const made = createStore<MoreState>()(() => ({
    wanted: SENDERS_PAGE_SIZE,
    status: "idle",
    error: null,
  }));
  mores.set(workspaceId, made);
  return made;
}

async function readList(workspaceId: string, signal?: AbortSignal) {
  const wanted = moreStoreOf(workspaceId).getState().wanted;
  let page = await service.list(workspaceId, null, { signal });
  const items = [...page.data];
  while (page.next_cursor && items.length < wanted) {
    page = await service.list(workspaceId, page.next_cursor, { signal });
    items.push(...page.data);
  }
  const { next_cursor, withheld_actions } = page;
  return { items, nextCursor: next_cursor, withheld: withheld_actions };
}

export const senderAllowlistSource = (
  workspaceId: string,
): ReadSource<SenderList> => ({
  key: `email-agent.sender-allowlist:${workspaceId}`,
  events: ["reset"],
  create: () =>
    createResourceStore<SenderList>(
      async ({ signal }) => ({ data: await readList(workspaceId, signal) }),
      {
        isEmpty: (list) => list.items.length === 0,
        invalidatedBy: service.subscribe,
      },
    ),
});

export async function showMoreSenders(
  store: SenderStore,
  workspaceId: string,
): Promise<number> {
  const more = moreStoreOf(workspaceId);
  const list = store.getState().resource.data;
  if (!list?.nextCursor || more.getState().status === "loading") return 0;
  more.setState({ status: "loading", error: null });
  try {
    const page = await service.list(workspaceId, list.nextCursor);
    const items = [...list.items, ...page.data];
    more.setState({ wanted: items.length, status: "idle" });
    await store.getState().refresh();
    return page.data.length;
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
    return 0;
  }
}

export function addSender(
  store: SenderStore,
  workspaceId: string,
  body: SenderEntryCreate,
) {
  return store.getState().write(
    "add",
    async ({ idempotencyKey }) => {
      await service.add(workspaceId, body, { idempotencyKey });
      return null;
    },
    { version: null, body },
  );
}

export function removeSender(
  store: SenderStore,
  workspaceId: string,
  entryId: string,
) {
  return store.getState().write(
    "remove",
    async () => {
      await service.remove(workspaceId, entryId);
      return null;
    },
    { version: null, body: entryId },
  );
}

export function resetMoreStores(): void {
  mores.clear();
}
// J10's allowlist store: the pages read so far, newest first, "Show more senders", and a sender added or removed, then read again.
