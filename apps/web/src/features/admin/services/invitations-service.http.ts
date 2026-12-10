import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  invitationPageSchema,
  invitationsSentSchema,
  membershipOptionsSchema,
} from "../schemas/invitation-schema";
import type { InvitationsService } from "./invitations-service";

const organisation = (id: string) => `/v1/organisations/${pathSegment(id)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const invitationsService: InvitationsService = {
  async list(workspaceId, { limit, cursor }) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/invitations`,
      { params: { limit, ...(cursor ? { cursor } : {}) } },
    );
    const parsed = invitationPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("invitations");
  },
  async getOptions(organisationId) {
    const response = await http.get<unknown>(
      `${organisation(organisationId)}/memberships/options`,
    );
    const parsed = membershipOptionsSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("membership options");
  },
  async send(organisationId, body, options) {
    const response = await http.post<unknown>(
      `${organisation(organisationId)}/invitations`,
      body,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const parsed = invitationsSentSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("sent invitations");
  },
};
// The live invitations service: the list, the options and the send with its Idempotency-Key through lib/http, parsed with Zod.
