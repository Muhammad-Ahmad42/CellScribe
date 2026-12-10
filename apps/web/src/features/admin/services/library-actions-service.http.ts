import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  type LibraryAction,
  libraryActionListSchema,
  libraryActionSchema,
} from "../schemas/library-action-schema";
import type { LibraryActionsService } from "./library-actions-service";

const pathOf = (workspaceId: string, rest = "") =>
  `/v1/workspaces/${pathSegment(workspaceId)}/library-actions${rest}`;

const actionPath = (workspaceId: string, actionId: string, rest = "") =>
  pathOf(workspaceId, `/${pathSegment(actionId)}${rest}`);

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

function parsed<T>(schema: Parser<T>, data: unknown, call: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw appError("defect", {
      title: `The ${call} /library-actions answer broke the contract.`,
    });
  }
  return result.data;
}

const actionOf = (data: unknown, call: string): LibraryAction =>
  parsed(libraryActionSchema, data, call);

export const libraryActionsService: LibraryActionsService = {
  async list(workspaceId, { retired, signal }) {
    const params = retired ? { retired: true } : undefined;
    const response = await http.get<unknown>(pathOf(workspaceId), {
      params,
      signal,
    });
    return parsed(libraryActionListSchema, response.data, "GET");
  },
  async create(workspaceId, body, options) {
    const response = await http.post<unknown>(pathOf(workspaceId), body, {
      headers: writeHeaders(options),
    });
    return actionOf(response.data, "POST");
  },
  async update(workspaceId, actionId, body, options) {
    const path = actionPath(workspaceId, actionId);
    const response = await http.patch<unknown>(path, body, {
      headers: writeHeaders(options),
    });
    return actionOf(response.data, "PATCH");
  },
  async retire(workspaceId, actionId, options) {
    const path = actionPath(workspaceId, actionId, "/retire");
    const response = await http.post<unknown>(path, undefined, {
      headers: writeHeaders(options),
    });
    return actionOf(response.data, "POST retire");
  },
};
// The live library actions service: GET and POST /library-actions, PATCH and POST retire on one, with If-Match, parsed by Zod.
