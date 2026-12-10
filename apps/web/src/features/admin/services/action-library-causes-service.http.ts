import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { causeFamilyPageSchema } from "../schemas/library-action-schema";
import type { ActionLibraryCausesService } from "./action-library-causes-service";

const LIMIT = 200;

export const actionLibraryCausesService: ActionLibraryCausesService = {
  async list(workspaceId, options) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/causes`,
      { params: { limit: LIMIT }, signal: options?.signal },
    );
    const result = causeFamilyPageSchema.safeParse(response.data);
    if (!result.success) {
      throw appError("defect", {
        title: "The GET /causes answer broke the contract.",
      });
    }
    return result.data;
  },
};
// The live cause list for J13: GET /causes through lib/http, one page of 200 holding the list, parsed by Zod.
