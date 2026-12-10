import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  supportGrantPageSchema,
  supportGrantSchema,
  supportStaffSchema,
} from "../schemas/support-grants-schema";
import type { SupportGrantsService } from "./support-grants-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

const grantPath = (workspaceId: string, grantId: string, verb: string) =>
  `${base(workspaceId)}/support-grants/${pathSegment(grantId)}/${verb}`;

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const supportGrantsService: SupportGrantsService = {
  async list(workspaceId, state, cursor, context) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/support-grants`,
      { params: { state, limit: 10, cursor }, signal: context?.signal },
    );
    return parsed(supportGrantPageSchema, response.data, "support grants");
  },
  async staff(workspaceId, context) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/support-staff`,
      { signal: context?.signal },
    );
    return parsed(supportStaffSchema, response.data, "support staff");
  },
  async grant(workspaceId, body, options) {
    const response = await http.post<unknown>(
      `${base(workspaceId)}/support-grants`,
      body,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    return parsed(supportGrantSchema, response.data, "support grant");
  },
  async extend(workspaceId, grantId, hours, options) {
    const response = await http.post<unknown>(
      grantPath(workspaceId, grantId, "extend"),
      { duration_hours: hours },
      { headers: writeHeaders(options) },
    );
    return parsed(supportGrantSchema, response.data, "support grant");
  },
  async end(workspaceId, grantId, options) {
    const response = await http.post<unknown>(
      grantPath(workspaceId, grantId, "end"),
      null,
      { headers: writeHeaders(options) },
    );
    return parsed(supportGrantSchema, response.data, "support grant");
  },
};
// The live support service: the grant lists, the staff, and grant, extend and end through lib/http, each answer parsed with Zod.
