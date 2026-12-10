import {
  type components,
  ssoProtocolValues,
  ssoTestResultValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type SsoSettings = components["schemas"]["SsoSettings"];
export type SsoSettingsUpdate = components["schemas"]["SsoSettingsUpdate"];
export type SsoTestRequest = components["schemas"]["SsoTestRequest"];
export type SsoTest = components["schemas"]["SsoTest"];
export type SsoMapping = components["schemas"]["SsoMapping"];
export type SsoProtocol = components["schemas"]["SsoProtocol"];
export type RoleOption = components["schemas"]["RoleOption"];
export type WorkspaceRef = components["schemas"]["WorkspaceRef"];

const text = () => z.string().check(z.minLength(1));
const option = z.object({ key: text(), label: text() });
const workspace = z.object({ id: text(), name: text() });

export const ssoTestSchema = z.object({
  result: z.enum(ssoTestResultValues),
  tested_at: text(),
  reason: z.nullable(z.string()),
  group_count: z.nullable(z.number()),
});

export const ssoSettingsSchema = z.object({
  enabled: z.boolean(),
  protocol: z.enum(ssoProtocolValues),
  provider_url: z.nullable(z.string()),
  client_id: z.nullable(z.string()),
  secret_set: z.boolean(),
  redirect_url: text(),
  domains: z.array(text()),
  mappings: z.array(
    z.object({ group: text(), role: option, workspace: workspace }),
  ),
  role_options: z.array(option),
  workspace_options: z.array(workspace),
  last_test: z.nullable(ssoTestSchema),
  version: z.number(),
});
// J5's types and the schemas that check the API's answers (J5 §6): the settings with no client secret, the mappings and the last test.
