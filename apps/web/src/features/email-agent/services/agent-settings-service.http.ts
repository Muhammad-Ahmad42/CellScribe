import { appError } from "@/lib/errors";
import { http, pathSegment, versionOf, writeHeaders } from "@/lib/http";

import { agentSettingsSchema } from "../schemas/agent-settings-schema";
import type { AgentSettingsService } from "./agent-settings-service";

const path = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/agent-settings`;

function parsed(data: unknown) {
  const result = agentSettingsSchema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", {
    title: "The agent settings answer broke the contract.",
  });
}

export const agentSettingsService: AgentSettingsService = {
  async get(workspaceId, options) {
    const response = await http.get<unknown>(path(workspaceId), {
      signal: options?.signal,
    });
    return { data: parsed(response.data), version: versionOf(response) };
  },
  async update(workspaceId, body, options) {
    const response = await http.patch<unknown>(path(workspaceId), body, {
      headers: writeHeaders(options),
    });
    return { data: parsed(response.data), version: versionOf(response) };
  },
};
// The live agent settings service: GET and PATCH /agent-settings through lib/http, with the ETag, If-Match and the key.
