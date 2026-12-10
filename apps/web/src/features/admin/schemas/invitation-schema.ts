import {
  type components,
  invitationStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Invitation = components["schemas"]["Invitation"];
export type InvitationState = components["schemas"]["InvitationState"];
export type InvitationPage = components["schemas"]["WorkspaceInvitationPage"];
export type InvitationsSend = components["schemas"]["InvitationsSend"];
export type InvitationRequest = components["schemas"]["InvitationRequest"];
export type InvitationsSent = components["schemas"]["InvitationsSent"];
export type MembershipOptions = components["schemas"]["MembershipOptions"];
export type WorkspaceRoleOptions =
  components["schemas"]["WorkspaceRoleOptions"];
export type WithheldAction = components["schemas"]["WithheldAction"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });

export const invitationSchema = z.object({
  id: z.uuid(),
  workspace_id: z.uuid(),
  workspace_name: text(),
  email: z.email(),
  role: text(),
  state: z.enum(invitationStateValues),
  created_at: instant(),
  expires_at: instant(),
  accepted_at: z.nullable(instant()),
  revoked_at: z.nullable(instant()),
});

const withheldSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

export const invitationPageSchema = z.object({
  data: z.array(invitationSchema),
  next_cursor: z.nullable(text()),
  withheld_actions: z.array(withheldSchema),
});

export const invitationsSentSchema = z.object({
  data: z.array(invitationSchema).check(z.minLength(1)),
});

const roleOptionSchema = z.object({ key: text(), label: text() });

export const membershipOptionsSchema = z.object({
  workspaces: z.array(
    z.object({
      id: z.uuid(),
      name: text(),
      role_options: z.array(roleOptionSchema).check(z.minLength(1)),
    }),
  ),
});
// The invitation shapes of B6 and O12 from the contract, and the Zod checks the live services parse answers with.
