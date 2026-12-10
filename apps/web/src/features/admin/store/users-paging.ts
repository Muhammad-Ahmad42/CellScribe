import { asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import { INVITATIONS_PAGE_SIZE } from "../lib/list-sizes";
import type { MoreStore } from "./invitations-store";

export interface PagedList<T> {
  items: T[];
  nextCursor: string | null;
  total: number;
}

export type PagedStore<T> = ResourceStore<PagedList<T>>;

export type PageRead<T> = (
  limit: number,
  cursor: string | null,
) => Promise<{ data: T[]; next_cursor: string | null; total: number }>;

async function readItems<T>(
  read: PageRead<T>,
  wanted: number,
): Promise<PagedList<T>> {
  let page = await read(Math.min(wanted, INVITATIONS_PAGE_SIZE), null);
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(INVITATIONS_PAGE_SIZE, page.next_cursor);
    items.push(...page.data);
  }
  return { items, nextCursor: page.next_cursor, total: page.total };
}

export function createPagedStore<T>(
  read: PageRead<T>,
  more: MoreStore,
  invalidatedBy?: (listener: () => void) => () => void,
): PagedStore<T> {
  return createResourceStore<PagedList<T>>(
    async () => ({ data: await readItems(read, more.getState().wanted) }),
    { isEmpty: (list) => list.items.length === 0, invalidatedBy },
  );
}

export async function showMorePaged<T>(
  store: PagedStore<T>,
  more: MoreStore,
  read: PageRead<T>,
): Promise<number> {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return 0;
  more.setState({ status: "loading", error: null });
  try {
    const page = await read(INVITATIONS_PAGE_SIZE, cursor);
    const { resource } = store.getState();
    const same = resource.loadedAt === before.loadedAt && !resource.refreshing;
    if (resource.data && same) {
      const items = [...resource.data.items, ...page.data];
      const data = { ...resource.data, items, nextCursor: page.next_cursor };
      store.setState({ resource: { ...resource, data } });
      more.setState({ wanted: items.length, status: "idle" });
      return page.data.length;
    }
    const held = before.data.items.length;
    more.setState({ wanted: held + page.data.length, status: "idle" });
    await store.getState().refresh();
    const now = store.getState().resource.data?.items.length ?? held;
    return Math.max(0, now - held);
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
    return 0;
  }
}

export function withItem<T extends { id: string }>(
  store: PagedStore<T>,
  item: T,
): { data: PagedList<T> } | null {
  const list = store.getState().resource.data;
  if (!list) return null;
  const items = list.items.map((each) => (each.id === item.id ? item : each));
  return { data: { ...list, items } };
}
// J3's paged lists in the registry: the pages read so far and the total, "Show more", and one row replaced by a write's answer.
