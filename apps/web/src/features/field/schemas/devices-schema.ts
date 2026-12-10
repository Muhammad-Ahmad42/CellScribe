import {
  type components,
  deviceAllowed_actionsValues,
  devicePageAllowed_actionsValues,
  deviceStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Device = components["schemas"]["Device"];
export type DevicePage = components["schemas"]["DevicePage"];
export type DeviceCodeIssued = components["schemas"]["DeviceCodeIssued"];
export type DeviceMembers = components["schemas"]["MemberList"];
export type DevicePerson = components["schemas"]["PersonRef"];
export type DeviceWithheld = components["schemas"]["WithheldAction"];

const text = z.string().check(z.minLength(1));
const instant = z.iso.datetime({ offset: true });
const person = z.object({ id: z.uuid(), name: text });

const withheld = z.object({
  action: text,
  code: z.enum(withheldActionCodeValues),
  reason: text,
  required_roles: z.array(text),
});

export const deviceSchema = z.object({
  id: z.uuid(),
  model: text,
  os: text,
  app_version: text,
  owner: person,
  enrolled_at: instant,
  last_seen_at: z.nullable(instant),
  state: z.enum(deviceStateValues),
  silent_days: z.nullable(z.int().check(z.gte(0))),
  allowed_actions: z.array(z.enum(deviceAllowed_actionsValues)),
  withheld_actions: z.array(withheld),
});

export const devicePageSchema = z.object({
  data: z.array(deviceSchema),
  next_cursor: z.nullable(text),
  total: z.int().check(z.gte(0)),
  silent_count: z.int().check(z.gte(0)),
  allowed_actions: z.array(z.enum(devicePageAllowed_actionsValues)),
  withheld_actions: z.array(withheld),
});

export const deviceCodeSchema = z.object({
  code: z.nullable(text),
  owner: person,
  expires_at: instant,
});

export const deviceMembersSchema = z.object({
  data: z.array(person),
  truncated: z.boolean(),
});
// J16's shapes (J16 §6; contract Part C): the devices page, a one-time code and the owner choices, checked by Zod at the service edge.
