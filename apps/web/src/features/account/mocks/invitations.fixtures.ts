import type { components } from "@cellscribe/contracts";

import { signInAccounts } from "@/lib/session/mocks/sign-in.fixtures";

export type InvitationPreview = components["schemas"]["InvitationPreview"];
export type InvitationAccepted = components["schemas"]["InvitationAccepted"];

export const invitationTokens = {
  new: "inv-new",
  existing: "inv-existing",
  expired: "inv-expired",
  used: "inv-used",
} as const;

const ORGANISATION_ID = "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92";
const ORGANISATION_NAME = "Sample Telecom";

export const invitationNew: InvitationPreview = {
  inviter_name: "Layla Haddad",
  organisation_name: ORGANISATION_NAME,
  workspace_name: "North region",
  role: "Engineer",
  email: signInAccounts.unverified.email,
  account_exists: false,
};

export const invitationExistingAccount: InvitationPreview = {
  inviter_name: "Layla Haddad",
  organisation_name: ORGANISATION_NAME,
  workspace_name: "South region",
  role: "Viewer",
  email: signInAccounts.active.email,
  account_exists: true,
};

export const invitationAccepted: InvitationAccepted = {
  joined: "workspace",
  organisation_id: ORGANISATION_ID,
  workspace_id: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10",
};

export const invitationAcceptedSouth: InvitationAccepted = {
  joined: "workspace",
  organisation_id: ORGANISATION_ID,
  workspace_id: "019a6f21-8e3b-7d14-b6c2-4a9f0e1d7c35",
};
// A2's invitation fixtures (A2 §6): who invited, the workspace, the role and the invited address, for the four tokens the specs name.
