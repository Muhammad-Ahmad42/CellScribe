import { type Count, type CountSource, createCountStore } from "@/lib/counts";
import type { ResourceStore } from "@/lib/store";

import { notificationsService } from "../services";

export function createUnreadCountStore(
  workspaceId: string,
): ResourceStore<Count> {
  return createCountStore(
    () => notificationsService.getUnreadCount(workspaceId),
    notificationsService.subscribe,
  );
}

export const unreadCountSource: CountSource = {
  key: "account.unread-count",
  events: ["notification.created", "notification.read", "reset"],
  create: createUnreadCountStore,
};
// The unread notifications count store of one workspace, and its source: key, live events, factory.
