import {
  type components,
  invitationStateValues,
  organisationInvitationAllowed_actionsValues,
  organisationUserAllowed_actionsValues,
  userStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type OrganisationUser = components["schemas"]["OrganisationUser"];
export type OrganisationUserPage =
  components["schemas"]["OrganisationUserPage"];
export type OrganisationInvitation =
  components["schemas"]["OrganisationInvitation"];
export type OrganisationInvitationPage =
  components["schemas"]["OrganisationInvitationPage"];
export type UserState = components["schemas"]["UserState"];
export type EnrolledDevice = components["schemas"]["EnrolledDevice"];
export type ApproverDuty = components["schemas"]["ApproverDuty"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });
const personRef = z.object({ id: z.uuid(), name: text() });

const withheldSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

export const organisationUserSchema = z.object({
  id: z.uuid(),
  display_name: text(),
  email: z.email(),
  is_org_admin: z.boolean(),
  memberships: z.array(
    z.object({
      workspace_id: z.uuid(),
      workspace_name: text(),
      role: text(),
    }),
  ),
  state: z.enum(userStateValues),
  deactivated_at: z.nullable(instant()),
  deactivated_by: z.nullable(personRef),
  devices: z.array(
    z.object({ model: text(), last_synced_at: z.nullable(instant()) }),
  ),
  approver_duties: z.array(
    z.object({
      workspace_id: z.uuid(),
      workspace_name: text(),
      item_types: z.array(text()),
    }),
  ),
  allowed_actions: z.array(z.enum(organisationUserAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const organisationInvitationSchema = z.object({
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
  invited_by: personRef,
  allowed_actions: z.array(z.enum(organisationInvitationAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

const pageOf = <T extends z.ZodMiniType>(item: T) =>
  z.object({
    data: z.array(item),
    next_cursor: z.nullable(text()),
    total: z.int().check(z.gte(0)),
  });

export const organisationUserPageSchema = pageOf(organisationUserSchema);
export const organisationInvitationPageSchema = pageOf(
  organisationInvitationSchema,
);
// J3's shapes from the contract: a person and an invitation across the organisation, their pages, and the Zod checks for live answers.
