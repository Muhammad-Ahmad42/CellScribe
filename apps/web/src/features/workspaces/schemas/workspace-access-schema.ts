import {
  type components,
  membershipAllowed_actionsValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Membership = components["schemas"]["Membership"];
export type MembershipPage = components["schemas"]["MembershipPage"];
export type MembershipCreate = components["schemas"]["MembershipCreate"];
export type MembershipUpdate = components["schemas"]["MembershipUpdate"];
export type MembershipEnded = components["schemas"]["MembershipEnded"];
export type MembershipCandidates =
  components["schemas"]["MembershipCandidates"];
export type MembershipOptions = components["schemas"]["MembershipOptions"];
export type PersonContact = components["schemas"]["PersonContact"];
export type RoleOption = components["schemas"]["RoleOption"];
export type EnrolledDevice = components["schemas"]["EnrolledDevice"];
export type MembershipAction = Membership["allowed_actions"][number];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });

const personSchema = z.object({
  id: z.uuid(),
  display_name: text(),
  email: z.email(),
});

const roleSchema = z.object({ key: text(), label: text() });

const withheldSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

export const membershipSchema = z.object({
  id: z.uuid(),
  user: personSchema,
  workspace: z.object({ id: z.uuid(), name: text() }),
  role: roleSchema,
  started_at: instant(),
  version: text(),
  devices: z.array(
    z.object({ model: text(), last_synced_at: z.nullable(instant()) }),
  ),
  allowed_actions: z.array(z.enum(membershipAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const membershipPageSchema = z.object({
  data: z.array(membershipSchema),
  next_cursor: z.nullable(text()),
});

export const membershipCandidatesSchema = z.object({
  data: z.array(personSchema),
});

export const membershipEndedSchema = z.object({
  id: z.uuid(),
  ended_at: instant(),
  devices_revoked: z.int().check(z.minimum(0)),
});

export const accessOptionsSchema = z.object({
  workspaces: z.array(
    z.object({
      id: z.uuid(),
      name: text(),
      role_options: z.array(roleSchema).check(z.minLength(1)),
    }),
  ),
});
// I2's membership shapes from the contract, and the Zod checks the live memberships service parses its answers with.
