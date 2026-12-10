import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  senderEntryPageSchema,
  senderEntrySchema,
} from "../schemas/sender-entry-schema";
import {
  SENDERS_PAGE_SIZE,
  type SenderAllowlistService,
} from "./sender-allowlist-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const path = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/sender-allowlist`;

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const senderAllowlistService: SenderAllowlistService = {
  async list(workspaceId, cursor, options) {
    const response = await http.get<unknown>(path(workspaceId), {
      params: { limit: SENDERS_PAGE_SIZE, cursor: cursor ?? undefined },
      signal: options?.signal,
    });
    return parsed(senderEntryPageSchema, response.data, "allowlist");
  },
  async add(workspaceId, body, options) {
    const response = await http.post<unknown>(path(workspaceId), body, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parsed(senderEntrySchema, response.data, "allowlist entry");
  },
  async remove(workspaceId, entryId) {
    await http.delete(`${path(workspaceId)}/${pathSegment(entryId)}`);
  },
};
// The live allowlist service: GET /sender-allowlist by cursor, POST an entry with its key, and DELETE one by its ID.
