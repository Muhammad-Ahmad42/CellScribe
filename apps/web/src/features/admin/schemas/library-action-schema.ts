import {
  actionHintParameterValues,
  type components,
  libraryActionAllowed_actionsValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type LibraryAction = components["schemas"]["LibraryAction"];
export type LibraryActionList = components["schemas"]["LibraryActionList"];
export type LibraryActionCreate = components["schemas"]["LibraryActionCreate"];
export type LibraryActionUpdate = components["schemas"]["LibraryActionUpdate"];
export type LibraryActionHint = components["schemas"]["LibraryActionHint"];
export type ActionHintParameter = components["schemas"]["ActionHintParameter"];
export type CauseFamily = components["schemas"]["CauseFamily"];
export type CauseFamilyPage = components["schemas"]["CauseFamilyPage"];
export type WithheldAction = components["schemas"]["WithheldAction"];

const text = () => z.string().check(z.minLength(1));

const personSchema = z.object({ id: text(), name: text() });

const withheldSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

export const libraryActionSchema = z.object({
  id: text(),
  cause_code: text(),
  title: text(),
  owner: text(),
  reference: z.nullable(text()),
  hints: z.array(
    z.object({
      parameter: z.enum(actionHintParameterValues),
      text: text(),
    }),
  ),
  written_by: personSchema,
  created_at: text(),
  updated_by: z.nullable(personSchema),
  updated_at: z.nullable(text()),
  retired_at: z.nullable(text()),
  retired_by: z.nullable(personSchema),
  version: z.number().check(z.int()),
  allowed_actions: z.array(z.enum(libraryActionAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const libraryActionListSchema = z.object({
  data: z.array(libraryActionSchema),
  truncated: z.boolean(),
  withheld_actions: z.array(withheldSchema),
});

export const causeFamilyPageSchema = z.object({
  data: z.array(
    z.object({
      code: text(),
      name: text(),
      causes: z.array(z.object({ code: text(), name: text() })),
    }),
  ),
  next_cursor: z.nullable(z.string()),
});
// J13's types and answers (J13 §6): a library action, the library read whole with its withheld add, and the cause list by family.
