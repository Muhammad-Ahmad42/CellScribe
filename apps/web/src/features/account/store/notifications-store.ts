import { createStore, type StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { Notification } from "../schemas/notification-schema";
import { notificationListService } from "../services";

export interface NotificationList {
  items: Notification[];
  nextCursor: string | null;
}

export interface OlderNotifications {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  loaded: number | null;
}

export type NotificationsStore = ResourceStore<NotificationList>;
export type OlderNotificationsStore = StoreApi<OlderNotifications>;

export const NOTIFICATIONS_KEY = "account.notifications";
export const OLDER_NOTIFICATIONS_KEY = "account.notifications.older";

export function createNotificationsStore(
  workspaceId: string,
): NotificationsStore {
  return createResourceStore<NotificationList>(
    async () => {
      const page = await notificationListService.list(workspaceId, null);
      return { data: { items: page.data, nextCursor: page.next_cursor } };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: notificationListService.subscribe,
    },
  );
}

export function createOlderNotificationsStore(): OlderNotificationsStore {
  return createStore<OlderNotifications>()(() => ({
    status: "idle",
    error: null,
    loaded: null,
  }));
}
// O3's stores in the workspace registry: the list's first page and the older pages joined to it, and the state of loading older ones.
