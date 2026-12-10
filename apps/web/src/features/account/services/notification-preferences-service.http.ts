import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { notificationPreferencesSchema } from "../schemas/notification-preferences-schema";
import type { NotificationPreferencesService } from "./notification-preferences-service";

const path = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/notification-preferences`;

function parsed(data: unknown) {
  const result = notificationPreferencesSchema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", {
    title: "The notification preferences answer broke the contract.",
  });
}

export const notificationPreferencesService: NotificationPreferencesService = {
  async get(workspaceId, options) {
    const response = await http.get<unknown>(path(workspaceId), {
      signal: options?.signal,
    });
    return parsed(response.data);
  },
  async replace(workspaceId, body, options) {
    const response = await http.put<unknown>(path(workspaceId), body, {
      headers: writeHeaders(options),
    });
    return parsed(response.data);
  },
};
// The live notification preferences service: GET and PUT …/notification-preferences with an Idempotency-Key, parsed with Zod.
