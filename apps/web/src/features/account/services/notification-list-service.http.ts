import { countSchema } from "@/lib/counts";
import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { notificationPageSchema } from "../schemas/notification-schema";
import {
  NOTIFICATIONS_PAGE_SIZE,
  type NotificationListService,
} from "./notification-list-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/notifications`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const notificationListService: NotificationListService = {
  async list(workspaceId, cursor) {
    const params = cursor
      ? { limit: NOTIFICATIONS_PAGE_SIZE, cursor }
      : { limit: NOTIFICATIONS_PAGE_SIZE };
    const response = await http.get<unknown>(base(workspaceId), { params });
    const parsed = notificationPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("notifications");
  },
  async markRead(workspaceId, notificationId, options) {
    await http.post(
      `${base(workspaceId)}/${pathSegment(notificationId)}/read`,
      undefined,
      { headers: writeHeaders(options) },
    );
  },
  async markAllRead(workspaceId, upTo, options) {
    const response = await http.post<unknown>(
      `${base(workspaceId)}/read-all`,
      { up_to: upTo },
      { headers: writeHeaders(options) },
    );
    const parsed = countSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("mark all read");
  },
};
// The live notification list service: GET …/notifications, POST …/{id}/read and …/read-all with an Idempotency-Key, parsed with Zod.
