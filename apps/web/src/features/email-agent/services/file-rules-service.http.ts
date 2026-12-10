import { appError } from "@/lib/errors";
import { http, pathSegment, versionOf, writeHeaders } from "@/lib/http";

import { fileRulesSchema } from "../schemas/file-rules-schema";
import type { FileRulesService } from "./file-rules-service";

const path = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/file-rules`;

function parsed(data: unknown) {
  const result = fileRulesSchema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", {
    title: "The attachment rules answer broke the contract.",
  });
}

export const fileRulesService: FileRulesService = {
  async get(workspaceId, options) {
    const response = await http.get<unknown>(path(workspaceId), {
      signal: options?.signal,
    });
    return { data: parsed(response.data), version: versionOf(response) };
  },
  async replace(workspaceId, body, options) {
    const response = await http.put<unknown>(path(workspaceId), body, {
      headers: writeHeaders(options),
    });
    return { data: parsed(response.data), version: versionOf(response) };
  },
};
// The live file rules service: GET and PUT /file-rules through lib/http, with the ETag, If-Match and the key.
