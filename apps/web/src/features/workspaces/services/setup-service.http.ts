import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { setupSchema } from "../schemas/setup-schema";
import type { SetupService } from "./setup-service";

const path = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/setup`;

function parse(data: unknown) {
  const parsed = setupSchema.safeParse(data);
  if (parsed.success) return parsed.data;
  throw appError("defect", { title: "The setup answer broke the contract." });
}

export const setupService: SetupService = {
  async getSetup(workspaceId) {
    const response = await http.get<unknown>(path(workspaceId));
    return parse(response.data);
  },
  async updateStep(workspaceId, stepKey, body, options) {
    const response = await http.patch<unknown>(
      `${path(workspaceId)}/steps/${pathSegment(stepKey)}`,
      body,
      { headers: writeHeaders(options) },
    );
    return parse(response.data);
  },
};
// The live setup service: GET /v1/workspaces/{ws}/setup and PATCH on one of its steps with If-Match, through lib/http, parsed with Zod.
