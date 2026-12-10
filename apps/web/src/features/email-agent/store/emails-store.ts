import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { EmailListItem, EmailPage } from "../schemas/emails-schema";
import { emailsService } from "../services";
import type { EmailFilters } from "../services/emails-service";

export const EMAILS_PAGE_SIZE = 50;

export interface EmailList {
  items: EmailListItem[];
  nextCursor: string | null;
}

export interface MoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type EmailListStore = ResourceStore<EmailList>;
export type MoreStore = StoreApi<MoreState>;

export const emailListKey = (workspaceId: string, filters: EmailFilters) =>
  [
    "emailAgent.emails",
    workspaceId,
    filters.type ?? "all",
    filters.state ?? "all",
    filters.day ?? "any",
  ].join(":");

export function createMoreStore(wanted = EMAILS_PAGE_SIZE): MoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    wanted,
  }));
}

async function readItems(
  workspaceId: string,
  filters: EmailFilters,
  wanted: number,
): Promise<EmailList> {
  const read = (cursor?: string) =>
    emailsService.listEmails(workspaceId, { ...filters, cursor });
  let page = await read();
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(page.next_cursor);
    items.push(...page.data);
  }
  return { items, nextCursor: page.next_cursor };
}

export function createEmailListStore(
  workspaceId: string,
  filters: EmailFilters,
  more: MoreStore,
): EmailListStore {
  return createResourceStore<EmailList>(
    async () => {
      const wanted = Math.max(EMAILS_PAGE_SIZE, more.getState().wanted);
      return { data: await readItems(workspaceId, filters, wanted) };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: emailsService.subscribe,
    },
  );
}

function join(store: EmailListStore, more: MoreStore, page: EmailPage) {
  const { resource } = store.getState();
  if (!resource.data) return;
  const items = [...resource.data.items, ...page.data];
  const data = { items, nextCursor: page.next_cursor };
  store.setState({ resource: { ...resource, data } });
  more.setState({ wanted: items.length });
}

export async function showMoreEmails(
  store: EmailListStore,
  more: MoreStore,
  workspaceId: string,
  filters: EmailFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await emailsService.listEmails(workspaceId, {
      ...filters,
      cursor,
    });
    if (store.getState().resource.loadedAt === before.loadedAt) {
      join(store, more, page);
    } else {
      more.setState({ wanted: before.data.items.length + EMAILS_PAGE_SIZE });
      await store.getState().refresh();
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}
// The emails list store of one filter set (F2 §6): its first pages, the next page joined at the foot, and a refresh that keeps the rows.
