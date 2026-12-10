import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  apiKeyCreatedSchema,
  apiKeyPageSchema,
  apiKeyScopeListSchema,
} from "../schemas/api-keys-schema";
import type { ApiKeysService } from "./api-keys-service";

const pathOf = (workspaceId: string, rest = "") =>
  `/v1/workspaces/${pathSegment(workspaceId)}/api-keys${rest}`;

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

function parsed<T>(schema: Parser<T>, data: unknown, call: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw appError("defect", {
      title: `The ${call} /api-keys answer broke the contract.`,
    });
  }
  return result.data;
}

export const apiKeysService: ApiKeysService = {
  async list(workspaceId, { limit, cursor, signal }) {
    const params = cursor ? { limit, cursor } : { limit };
    const response = await http.get<unknown>(pathOf(workspaceId), {
      params,
      signal,
    });
    return parsed(apiKeyPageSchema, response.data, "GET");
  },
  async scopes(workspaceId, { signal }) {
    const response = await http.get<unknown>(pathOf(workspaceId, "/scopes"), {
      signal,
    });
    return parsed(apiKeyScopeListSchema, response.data, "GET scopes");
  },
  async create(workspaceId, body, options) {
    const response = await http.post<unknown>(pathOf(workspaceId), body, {
      headers: writeHeaders(options),
    });
    return parsed(apiKeyCreatedSchema, response.data, "POST");
  },
  async revoke(workspaceId, keyId) {
    await http.delete(pathOf(workspaceId, `/${pathSegment(keyId)}`));
  },
};
// The live API keys service: list, scopes, create (the value once, never kept) and revoke; every answer parsed by Zod.
