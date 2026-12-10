import { countSchema } from "@/lib/counts";
import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import type { NotificationsService } from "./notifications-service";

export const notificationsService: NotificationsService = {
  async getUnreadCount(workspaceId) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/notifications/unread-count`,
    );
    const parsed = countSchema.safeParse(response.data);
    if (!parsed.success) {
      throw appError("defect", {
        title: "The unread count answer broke the contract.",
      });
    }
    return parsed.data;
  },
};
// The live notifications service: GET /v1/workspaces/{ws}/notifications/unread-count through lib/http, parsed with Zod.
