import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";
import type * as z from "@/lib/zod";

import {
  listChangeSchema,
  listDetailSchema,
  listMemberPageSchema,
  listRowPageSchema,
} from "../schemas/recipient-list-admin-schema";
import type { RecipientListAdminService } from "./recipient-list-admin-service";

const root = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;
const lists = (workspaceId: string) => `${root(workspaceId)}/recipient-lists`;
const changes = (workspaceId: string) =>
  `${root(workspaceId)}/recipient-list-changes`;

function parsed<T>(schema: z.ZodMiniType<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const recipientListAdminService: RecipientListAdminService = {
  async list(workspaceId, cursor, options) {
    const response = await http.get<unknown>(lists(workspaceId), {
      params: { limit: 50, cursor: cursor ?? undefined },
      signal: options?.signal,
    });
    return parsed(listRowPageSchema, response.data, "recipient lists");
  },
  async get(workspaceId, listId, options) {
    const path = `${lists(workspaceId)}/${pathSegment(listId)}`;
    const response = await http.get<unknown>(path, { signal: options?.signal });
    return parsed(listDetailSchema, response.data, "recipient list");
  },
  async members(workspaceId, listId, cursor, options) {
    const path = `${lists(workspaceId)}/${pathSegment(listId)}/members`;
    const response = await http.get<unknown>(path, {
      params: { limit: 50, cursor: cursor ?? undefined },
      signal: options?.signal,
    });
    return parsed(listMemberPageSchema, response.data, "list members");
  },
  async getChange(workspaceId, changeId, options) {
    const path = `${changes(workspaceId)}/${pathSegment(changeId)}`;
    const response = await http.get<unknown>(path, { signal: options?.signal });
    return parsed(listChangeSchema, response.data, "list change");
  },
  async create(workspaceId, body, options) {
    const response = await http.post<unknown>(lists(workspaceId), body, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parsed(listDetailSchema, response.data, "new list");
  },
  async proposeChange(workspaceId, listId, body, options) {
    const path = `${lists(workspaceId)}/${pathSegment(listId)}/changes`;
    const response = await http.post<unknown>(path, body, {
      headers: writeHeaders(options),
    });
    return parsed(listChangeSchema, response.data, "list change");
  },
  async withdraw(workspaceId, changeId, options) {
    const path = `${changes(workspaceId)}/${pathSegment(changeId)}/withdraw`;
    const response = await http.post<unknown>(path, null, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parsed(listChangeSchema, response.data, "withdrawn change");
  },
  async decide(workspaceId, approvalId, body, options) {
    const path = `${root(workspaceId)}/approvals/${pathSegment(approvalId)}/decision`;
    await http.post<unknown>(path, body, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
  },
};
// The live recipient list admin service: J11's reads and writes through lib/http, each answer parsed with Zod.
