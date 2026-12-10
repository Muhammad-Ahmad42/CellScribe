import { ssoProtocolValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import type {
  SsoSettings,
  SsoSettingsUpdate,
  SsoTestRequest,
} from "./sso-schema";
import { domainsOf, type SsoValues } from "./sso-rules";

export const valuesOf = (settings: SsoSettings): SsoValues => ({
  enabled: settings.enabled,
  protocol: settings.protocol,
  provider_url: settings.provider_url ?? "",
  client_id: settings.client_id ?? "",
  client_secret: "",
  domains: settings.domains.join(", "),
  mappings: settings.mappings.map(({ group, role, workspace }) => ({
    group,
    role: role.key,
    workspace_id: workspace.id,
  })),
});

const connection = (values: SsoValues) => {
  const oidc = values.protocol === "oidc";
  const secret = oidc && values.client_secret ? values.client_secret : null;
  return {
    protocol: values.protocol,
    provider_url: values.provider_url.trim(),
    client_id: oidc ? values.client_id.trim() : null,
    ...(secret ? { client_secret: secret } : {}),
  };
};

export const toSsoTest = (values: SsoValues): SsoTestRequest =>
  connection(values);

export function toSsoUpdate(values: SsoValues): SsoSettingsUpdate {
  const { provider_url: url, ...rest } = connection(values);
  return {
    ...rest,
    enabled: values.enabled,
    provider_url: url || null,
    domains: domainsOf(values.domains),
    mappings: values.mappings.map((row) => ({
      ...row,
      group: row.group.trim(),
    })),
  };
}

const settled = (values: SsoValues) => ({
  ...values,
  provider_url: values.provider_url.trim(),
  client_id: values.protocol === "oidc" ? values.client_id.trim() : "",
  domains: domainsOf(values.domains).join(","),
});

export const sameValues = (one: SsoValues, other: SsoValues): boolean =>
  JSON.stringify(settled(one)) === JSON.stringify(settled(other));

export const ssoDraftSchema = z.object({
  enabled: z.boolean(),
  protocol: z.enum(ssoProtocolValues),
  provider_url: z.string(),
  client_id: z.string(),
  domains: z.string(),
  mappings: z.array(
    z.object({
      group: z.string(),
      role: z.string(),
      workspace_id: z.string(),
    }),
  ),
});

export type SsoDraft = z.infer<typeof ssoDraftSchema>;

export const draftOf = (values: SsoValues): SsoDraft => ({
  enabled: values.enabled,
  protocol: values.protocol,
  provider_url: values.provider_url,
  client_id: values.client_id,
  domains: values.domains,
  mappings: values.mappings,
});
// J5's form values from the saved settings and back to the PUT and test bodies, the secret only when typed and never in a draft.
