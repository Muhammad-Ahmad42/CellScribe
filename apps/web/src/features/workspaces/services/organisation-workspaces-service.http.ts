import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";
import type * as z from "@/lib/zod";

import {
  organisationWorkspacePageSchema,
  organisationWorkspaceSchema,
} from "../schemas/organisation-workspaces-schema";
import type { OrganisationWorkspacesService } from "./organisation-workspaces-service";

const PAGE_SIZE = 50;

const path = (organisationId: string) =>
  `/v1/organisations/${pathSegment(organisationId)}/workspaces`;

function parse<T>(schema: z.ZodMiniType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (parsed.success) return parsed.data;
  throw appError("defect", {
    title: "The workspaces answer broke the contract.",
  });
}

export const organisationWorkspacesService: OrganisationWorkspacesService = {
  async listWorkspaces(organisationId, cursor) {
    const params = cursor ? { limit: PAGE_SIZE, cursor } : { limit: PAGE_SIZE };
    const response = await http.get<unknown>(path(organisationId), {
      params,
    });
    return parse(organisationWorkspacePageSchema, response.data);
  },
  async assignMeAdmin(organisationId, workspaceId, userId, options) {
    const response = await http.post<unknown>(
      `${path(organisationId)}/${pathSegment(workspaceId)}/admins`,
      { user_id: userId },
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    return parse(organisationWorkspaceSchema, response.data);
  },
};
// The live organisation workspaces service: the list with its cursor and the admins POST with its Idempotency-Key, parsed with Zod.
