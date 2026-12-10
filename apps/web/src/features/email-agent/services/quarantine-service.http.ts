import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  allowlistEntrySchema,
  quarantinedEmailSchema,
  quarantinePageSchema,
  quarantineReleaseAcceptedSchema,
} from "../schemas/quarantine-schema";
import type { QuarantineService } from "./quarantine-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/quarantine`;

const one = (workspaceId: string, emailId: string) =>
  `${base(workspaceId)}/${pathSegment(emailId)}`;

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const quarantineService: QuarantineService = {
  async list(workspaceId, { cursor, limit }, options) {
    const response = await http.get<unknown>(base(workspaceId), {
      params: { cursor, limit },
      signal: options?.signal,
    });
    return parsed(quarantinePageSchema, response.data, "held emails");
  },
  async get(workspaceId, emailId, options) {
    const response = await http.get<unknown>(one(workspaceId, emailId), {
      signal: options?.signal,
    });
    return parsed(quarantinedEmailSchema, response.data, "held email");
  },
  async release(workspaceId, emailId, options) {
    const path = `${one(workspaceId, emailId)}/release`;
    const response = await http.post<unknown>(path, null, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parsed(quarantineReleaseAcceptedSchema, response.data, "release");
  },
  async allowSender(workspaceId, emailId, options) {
    const path = `${one(workspaceId, emailId)}/allow-sender`;
    const response = await http.post<unknown>(path, null, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parsed(allowlistEntrySchema, response.data, "allowlist entry");
  },
  async remove(workspaceId, emailId, options) {
    await http.delete(one(workspaceId, emailId), {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
  },
};
// The live quarantine service: the held emails, one held email and its three writes through lib/http, each answer parsed with Zod.
