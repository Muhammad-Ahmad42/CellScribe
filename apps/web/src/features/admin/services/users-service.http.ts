import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  organisationInvitationPageSchema,
  organisationInvitationSchema,
  organisationUserPageSchema,
  organisationUserSchema,
} from "../schemas/users-schema";
import type { UsersService } from "./users-service";

const organisation = (id: string) => `/v1/organisations/${pathSegment(id)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

const pageParams = (limit: number, cursor: string | null) => ({
  params: { limit, ...(cursor ? { cursor } : {}) },
});

export const usersService: UsersService = {
  async listPeople(organisationId, { limit, cursor }) {
    const response = await http.get<unknown>(
      `${organisation(organisationId)}/users`,
      pageParams(limit, cursor),
    );
    const parsed = organisationUserPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("users");
  },
  async changePerson(organisationId, userId, action, options) {
    const response = await http.post<unknown>(
      `${organisation(organisationId)}/users/${pathSegment(userId)}/${action}`,
      undefined,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const parsed = organisationUserSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("user");
  },
  async listInvitations(organisationId, { limit, cursor }) {
    const response = await http.get<unknown>(
      `${organisation(organisationId)}/invitations`,
      pageParams(limit, cursor),
    );
    const parsed = organisationInvitationPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("invitations");
  },
  async changeInvitation(organisationId, invitationId, action, options) {
    const path = `invitations/${pathSegment(invitationId)}/${action}`;
    const response = await http.post<unknown>(
      `${organisation(organisationId)}/${path}`,
      undefined,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const parsed = organisationInvitationSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("invitation");
  },
};
// The live J3 service: both lists and the four writes with their Idempotency-Key through lib/http, each answer parsed with Zod.
