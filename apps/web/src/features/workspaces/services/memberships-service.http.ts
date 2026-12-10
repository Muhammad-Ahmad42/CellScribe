import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  accessOptionsSchema,
  membershipCandidatesSchema,
  membershipEndedSchema,
  membershipPageSchema,
  membershipSchema,
} from "../schemas/workspace-access-schema";
import type { MembershipsService } from "./memberships-service";

const CANDIDATE_LIMIT = 20;

const memberships = (organisationId: string) =>
  `/v1/organisations/${pathSegment(organisationId)}/memberships`;

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

function parse<T>(schema: Parser<T>, data: unknown, what: string): T {
  const parsed = schema.safeParse(data);
  if (parsed.success) return parsed.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const membershipsService: MembershipsService = {
  async list(organisationId, { workspace, limit, cursor }) {
    const params = { limit, ...(workspace ? { workspace } : {}) };
    const response = await http.get<unknown>(memberships(organisationId), {
      params: { ...params, ...(cursor ? { cursor } : {}) },
    });
    return parse(membershipPageSchema, response.data, "memberships");
  },
  async options(organisationId) {
    const path = `${memberships(organisationId)}/options`;
    const response = await http.get<unknown>(path);
    return parse(accessOptionsSchema, response.data, "membership options");
  },
  async candidates(organisationId, workspace) {
    const path = `${memberships(organisationId)}/candidates`;
    const params = { workspace, limit: CANDIDATE_LIMIT };
    const response = await http.get<unknown>(path, { params });
    return parse(membershipCandidatesSchema, response.data, "candidates").data;
  },
  async add(organisationId, body, options) {
    const response = await http.post<unknown>(
      memberships(organisationId),
      body,
      {
        headers: writeHeaders({ ...options, ifMatch: null }),
      },
    );
    return parse(membershipSchema, response.data, "membership");
  },
  async changeRole(organisationId, membershipId, role, options) {
    const path = `${memberships(organisationId)}/${pathSegment(membershipId)}`;
    const response = await http.patch<unknown>(
      path,
      { role },
      { headers: writeHeaders(options) },
    );
    return parse(membershipSchema, response.data, "membership");
  },
  async end(organisationId, membershipId, options) {
    const path = `${memberships(organisationId)}/${pathSegment(membershipId)}/end`;
    const response = await http.post<unknown>(path, undefined, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parse(membershipEndedSchema, response.data, "ended membership");
  },
};
// The live memberships service: the list, choices and people, and the writes with Idempotency-Key or If-Match, parsed with Zod.
