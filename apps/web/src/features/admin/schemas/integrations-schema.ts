import {
  type components,
  integrationAllowed_actionsValues,
  integrationCategoryValues,
  integrationFieldKeyValues,
  integrationKindValues,
  integrationListAllowed_actionsValues,
  integrationStatusValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Integration = components["schemas"]["Integration"];
export type IntegrationList = components["schemas"]["IntegrationList"];
export type IntegrationCreate = components["schemas"]["IntegrationCreate"];
export type IntegrationKind = components["schemas"]["IntegrationKind"];
export type IntegrationCategory = components["schemas"]["IntegrationCategory"];
export type IntegrationKindOption =
  components["schemas"]["IntegrationKindOption"];
export type IntegrationField = components["schemas"]["IntegrationField"];
export type WithheldAction = components["schemas"]["WithheldAction"];

const text = () => z.string().check(z.minLength(1));

export const withheldSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

export const integrationSchema = z.object({
  id: text(),
  kind: z.enum(integrationKindValues),
  category: z.enum(integrationCategoryValues),
  name: text(),
  status: z.enum(integrationStatusValues),
  last_tested_at: z.nullable(text()),
  last_failure: z.nullable(text()),
  secret_set: z.boolean(),
  allowed_actions: z.array(z.enum(integrationAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

const kindOptionSchema = z.object({
  kind: z.enum(integrationKindValues),
  category: z.enum(integrationCategoryValues),
  label: text(),
  fields: z.array(
    z.object({
      key: z.enum(integrationFieldKeyValues),
      label: text(),
      secret: z.boolean(),
    }),
  ),
});

export const integrationListSchema = z.object({
  data: z.array(integrationSchema),
  kind_options: z.array(kindOptionSchema),
  allowed_actions: z.array(z.enum(integrationListAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});
// J15's connections (J15 §6.1): a connection, the list with its kind options and the withheld connect, parsed at the edge.
