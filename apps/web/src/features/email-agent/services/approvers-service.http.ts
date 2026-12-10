import { appError } from "@/lib/errors";
import { http, pathSegment, versionOf, writeHeaders } from "@/lib/http";

import { approversSchema, candidatesSchema } from "../schemas/approvers-schema";
import type { ApproversService } from "./approvers-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const path = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/approvers`;

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const approversService: ApproversService = {
  async get(workspaceId, options) {
    const response = await http.get<unknown>(path(workspaceId), {
      signal: options?.signal,
    });
    const data = parsed(approversSchema, response.data, "approvers");
    return { data, version: versionOf(response) };
  },
  async replace(workspaceId, body, options) {
    const response = await http.put<unknown>(path(workspaceId), body, {
      headers: writeHeaders(options),
    });
    const data = parsed(approversSchema, response.data, "approvers");
    return { data, version: versionOf(response) };
  },
  async candidates(workspaceId, subject, options) {
    const response = await http.get<unknown>(
      `${path(workspaceId)}/candidates`,
      { params: { subject_type: subject }, signal: options?.signal },
    );
    return parsed(candidatesSchema, response.data, "candidates").data;
  },
};
// The live approvers service: GET and PUT /approvers with the ETag, If-Match and the key, and GET /approvers/candidates per type.
