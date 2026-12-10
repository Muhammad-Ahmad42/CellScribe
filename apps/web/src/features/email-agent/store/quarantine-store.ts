import { asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { QuarantineItem } from "../schemas/quarantine-schema";
import { quarantineService } from "../services";
import {
  createMoreStore,
  EMAILS_PAGE_SIZE,
  type MoreStore,
} from "./emails-store";

export { createMoreStore, type MoreStore };

export interface HeldList {
  items: QuarantineItem[];
  total: number;
  nextCursor: string | null;
}

export type HeldListStore = ResourceStore<HeldList>;

export const heldListKey = (workspaceId: string) =>
  `emailAgent.quarantine:${workspaceId}`;

async function readItems(
  workspaceId: string,
  wanted: number,
): Promise<HeldList> {
  const read = (cursor?: string) =>
    quarantineService.list(workspaceId, { cursor });
  let page = await read();
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(page.next_cursor);
    items.push(...page.data);
  }
  return { items, total: page.total, nextCursor: page.next_cursor };
}

export function createHeldListStore(
  workspaceId: string,
  more: MoreStore,
): HeldListStore {
  return createResourceStore<HeldList>(
    async () => {
      const wanted = Math.max(EMAILS_PAGE_SIZE, more.getState().wanted);
      return { data: await readItems(workspaceId, wanted) };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: quarantineService.subscribe,
    },
  );
}

export async function showMoreHeld(
  store: HeldListStore,
  more: MoreStore,
  workspaceId: string,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await quarantineService.list(workspaceId, { cursor });
    if (store.getState().resource.loadedAt === before.loadedAt) {
      const items = [...before.data.items, ...page.data];
      const data = { items, total: page.total, nextCursor: page.next_cursor };
      store.setState({ resource: { ...before, data } });
      more.setState({ wanted: items.length });
    } else {
      more.setState({ wanted: before.data.items.length + EMAILS_PAGE_SIZE });
      await store.getState().refresh();
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}
// The held-email list store of one workspace (F7 §6): its first pages, the next page joined at the foot, and a refresh that keeps the rows.
