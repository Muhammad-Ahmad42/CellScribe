import {
  type components,
  grantDurationValues,
  supportGrantAllowed_actionsValues,
  supportGrantStateValues,
  supportStaffModeValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type SupportGrant = components["schemas"]["SupportGrant"];
export type SupportGrantPage = components["schemas"]["SupportGrantPage"];
export type SupportStaff = components["schemas"]["SupportStaff"];
export type SupportPerson = components["schemas"]["SupportPerson"];
export type SupportGrantCreate = components["schemas"]["SupportGrantCreate"];
export type GrantDuration = components["schemas"]["GrantDuration"];
export type WithheldAction = components["schemas"]["WithheldAction"];

export const GRANT_DURATIONS = grantDurationValues;

const text = () => z.string().check(z.minLength(1));

const personSchema = z.object({
  id: text(),
  display_name: text(),
  team_label: text(),
});

const personRefSchema = z.object({ id: text(), name: text() });

const withheldSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

export const supportGrantSchema = z.object({
  id: text(),
  grantee: personSchema,
  granted_by: personRefSchema,
  reason: text(),
  starts_at: text(),
  ends_at: text(),
  state: z.enum(supportGrantStateValues),
  revoked_at: z.nullable(text()),
  revoked_by: z.nullable(personRefSchema),
  last_used_at: z.nullable(text()),
  version: z.number().check(z.int()),
  allowed_actions: z.array(z.enum(supportGrantAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const supportGrantPageSchema = z.object({
  data: z.array(supportGrantSchema),
  next_cursor: z.nullable(text()),
  withheld_actions: z.array(withheldSchema),
});

export const supportStaffSchema = z.object({
  mode: z.enum(supportStaffModeValues),
  people: z.array(personSchema),
});

export interface SupportAccess {
  staff: SupportStaff;
  active: SupportGrant[];
  past: SupportGrant[];
  pastCursor: string | null;
  withheld: WithheldAction[];
}
// J21's support grants and staff from the contract (J21 §6), with the Zod checks the live service parses its answers with.
