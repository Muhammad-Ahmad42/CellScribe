import type { Count } from "@/lib/counts";
import type { WriteOptions } from "@/lib/store";

import type { NotificationPage } from "../schemas/notification-schema";

export const NOTIFICATIONS_PAGE_SIZE = 20;

export interface NotificationListService {
  list(workspaceId: string, cursor: string | null): Promise<NotificationPage>;
  markRead(
    workspaceId: string,
    notificationId: string,
    options: WriteOptions,
  ): Promise<void>;
  markAllRead(
    workspaceId: string,
    upTo: string,
    options: WriteOptions,
  ): Promise<Count>;
  subscribe?(listener: () => void): () => void;
}
// The notification list service (O3 §6, §7): a page of 20 by cursor, mark one read, mark all read up to a time, and the mock signal.
