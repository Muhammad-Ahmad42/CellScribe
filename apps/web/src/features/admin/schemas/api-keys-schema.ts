import {
  apiKeyAllowed_actionsValues,
  apiKeyPageAllowed_actionsValues,
  apiKeyStateValues,
  type components,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { withheldSchema } from "./integrations-schema";

export type ApiKey = components["schemas"]["ApiKey"];
export type ApiKeyPage = components["schemas"]["ApiKeyPage"];
export type ApiKeyCreate = components["schemas"]["ApiKeyCreate"];
export type ApiKeyCreated = components["schemas"]["ApiKeyCreated"];
export type ApiKeyScope = components["schemas"]["ApiKeyScope"];
export type ApiKeyScopeList = components["schemas"]["ApiKeyScopeList"];

const text = () => z.string().check(z.minLength(1));

const scopeSchema = z.object({ scope: text(), label: text() });

export const apiKeySchema = z.object({
  id: text(),
  name: text(),
  scopes: z.array(scopeSchema),
  expires_at: text(),
  state: z.enum(apiKeyStateValues),
  created_by: z.nullable(z.object({ id: text(), name: text() })),
  created_at: text(),
  allowed_actions: z.array(z.enum(apiKeyAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const apiKeyPageSchema = z.object({
  data: z.array(apiKeySchema),
  next_cursor: z.nullable(z.string()),
  allowed_actions: z.array(z.enum(apiKeyPageAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const apiKeyCreatedSchema = z.object({
  key: apiKeySchema,
  secret: z.nullable(z.string()),
});

export const apiKeyScopeListSchema = z.object({
  data: z.array(scopeSchema),
  max_expiry_days: z.number().check(z.int()),
});
// J15's keys (J15 §6.2): a key, a page of keys, the created key with its value once, and the scope choices, parsed at the edge.
