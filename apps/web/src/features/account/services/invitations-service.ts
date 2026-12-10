import type { components } from "@cellscribe/contracts";

export type InvitationPreview = components["schemas"]["InvitationPreview"];
export type InvitationAccepted = components["schemas"]["InvitationAccepted"];

export interface NewAccount {
  token: string;
  name: string;
  password: string;
}

export interface InvitationsService {
  preview(token: string): Promise<InvitationPreview>;
  accept(token: string, idempotencyKey: string): Promise<InvitationAccepted>;
  createAccount(account: NewAccount): Promise<void>;
}
// The invitations service (A2 §6, §7): read an invitation by token, join with an Idempotency-Key, make the account.
