import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { workspaceCreatedSchema } from "../schemas/organisation-schema";
import type { WorkspaceService } from "./workspace-service";

export const workspaceService: WorkspaceService = {
  async createWorkspace(organisationId, body, options) {
    const response = await http.post<unknown>(
      `/v1/organisations/${pathSegment(organisationId)}/workspaces`,
      body,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const parsed = workspaceCreatedSchema.safeParse(response.data);
    if (parsed.success) return parsed.data;
    throw appError("defect", {
      title: "The created workspace answer broke the contract.",
    });
  },
};
// The live workspace service: POST /v1/organisations/{id}/workspaces with its Idempotency-Key through lib/http, parsed with Zod.
