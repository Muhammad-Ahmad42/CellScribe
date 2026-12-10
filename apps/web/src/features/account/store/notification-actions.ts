import { now } from "@/lib/clock";
import type { Count } from "@/lib/counts";
import { asAppError } from "@/lib/errors";
import type { ResourceStore, WriteOutcome } from "@/lib/store";

import { notificationListService } from "../services";
import type {
  NotificationList,
  NotificationsStore,
  OlderNotificationsStore,
} from "./notifications-store";

const stamp = () => new Date(now()).toISOString();

function marked(
  list: NotificationList | null,
  isRead: (createdAt: string, id: string) => boolean,
): { data: NotificationList } | null {
  if (!list) return null;
  const at = stamp();
  const items = list.items.map((item) =>
    item.read_at === null && isRead(item.created_at, item.id)
      ? { ...item, read_at: at }
      : item,
  );
  return { data: { ...list, items } };
}

export function markRead(
  store: NotificationsStore,
  workspaceId: string,
  id: string,
): Promise<WriteOutcome<NotificationList>> {
  return store.getState().write(`read:${id}`, async (options) => {
    await notificationListService.markRead(workspaceId, id, options);
    return marked(store.getState().resource.data, (_, each) => each === id);
  });
}

export async function markAllRead(
  store: NotificationsStore,
  workspaceId: string,
  upTo: string,
): Promise<{ ok: boolean; count: number }> {
  let count = 0;
  const outcome = await store.getState().write("read-all", async (options) => {
    const answer = await notificationListService.markAllRead(
      workspaceId,
      upTo,
      options,
    );
    count = answer.count;
    return marked(store.getState().resource.data, (at) => at <= upTo);
  });
  return { ok: outcome.ok, count };
}

export async function showOlder(
  store: NotificationsStore,
  older: OlderNotificationsStore,
  workspaceId: string,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!cursor || older.getState().status === "loading") return;
  older.setState({ status: "loading", error: null });
  try {
    const page = await notificationListService.list(workspaceId, cursor);
    const current = store.getState().resource;
    if (current.loadedAt !== before.loadedAt || !current.data) return;
    const items = [...current.data.items, ...page.data];
    const data = { items, nextCursor: page.next_cursor };
    store.setState({ resource: { ...current, data } });
    older.setState({ status: "idle", loaded: page.data.length });
  } catch (failure) {
    older.setState({ status: "error", error: asAppError(failure) });
  }
}

export function lowerCount(store: ResourceStore<Count>, by: number) {
  const { resource } = store.getState();
  if (!resource.data || by <= 0) return;
  const count = Math.max(0, resource.data.count - by);
  const status = count === 0 ? "empty" : "ready";
  store.setState({ resource: { ...resource, status, data: { count } } });
}
// O3's actions on its stores: mark one or all read with an Idempotency-Key, join the next page, and lower C1's unread count.
