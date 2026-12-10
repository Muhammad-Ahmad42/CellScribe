import type { WriteOptions } from "@/lib/store";

import type {
  InvitationPage,
  InvitationsSend,
  InvitationsSent,
  MembershipOptions,
} from "../schemas/invitation-schema";

export interface InvitationListQuery {
  limit: number;
  cursor: string | null;
}

export interface InvitationsService {
  list(
    workspaceId: string,
    query: InvitationListQuery,
  ): Promise<InvitationPage>;
  getOptions(organisationId: string): Promise<MembershipOptions>;
  send(
    organisationId: string,
    body: InvitationsSend,
    options: WriteOptions,
  ): Promise<InvitationsSent>;
  subscribe?(listener: () => void): () => void;
}
// The invitations service (B6 §6, O12 §6): a page of a workspace's invitations, the workspaces and roles to choose, and the send.
