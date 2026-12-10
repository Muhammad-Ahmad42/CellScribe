import { ssoProtocolValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type SsoProblem =
  | "providerUrl"
  | "clientId"
  | "clientSecret"
  | "domain"
  | "group"
  | "role"
  | "workspace"
  | "duplicate";

export interface SsoMappingValue {
  group: string;
  role: string;
  workspace_id: string;
}

export interface SsoValues {
  enabled: boolean;
  protocol: (typeof ssoProtocolValues)[number];
  provider_url: string;
  client_id: string;
  client_secret: string;
  domains: string;
  mappings: SsoMappingValue[];
}

export interface SsoIssue {
  path: (string | number)[];
  problem: SsoProblem;
}

const DOMAIN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const SEPARATORS = /[\s,;]+/;

export const domainsOf = (text: string): string[] => [
  ...new Set(
    text
      .split(SEPARATORS)
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean),
  ),
];

export function isFullAddress(text: string): boolean {
  try {
    const url = new URL(text.trim());
    return ["http:", "https:"].includes(url.protocol) && url.hostname !== "";
  } catch {
    return false;
  }
}

export type ConnectionField = "provider_url" | "client_id" | "client_secret";

export interface ConnectionIssue extends SsoIssue {
  path: [ConnectionField];
}

export function connectionIssues(
  values: SsoValues,
  secretSet: boolean,
): ConnectionIssue[] {
  const issues: ConnectionIssue[] = [];
  if (!isFullAddress(values.provider_url)) {
    issues.push({ path: ["provider_url"], problem: "providerUrl" });
  }
  if (values.protocol !== "oidc") return issues;
  if (!values.client_id.trim()) {
    issues.push({ path: ["client_id"], problem: "clientId" });
  }
  if (!values.client_secret && !secretSet) {
    issues.push({ path: ["client_secret"], problem: "clientSecret" });
  }
  return issues;
}

function mappingIssues({ mappings }: SsoValues): SsoIssue[] {
  const seen = new Set<string>();
  return mappings.flatMap((row, index) => {
    const group = row.group.trim();
    const at = (field: string) => ["mappings", index, field];
    const found: SsoIssue[] = [];
    if (!group) found.push({ path: at("group"), problem: "group" });
    else if (seen.has(group)) {
      found.push({ path: at("group"), problem: "duplicate" });
    }
    seen.add(group);
    if (!row.role) found.push({ path: at("role"), problem: "role" });
    if (!row.workspace_id) {
      found.push({ path: at("workspace_id"), problem: "workspace" });
    }
    return found;
  });
}

function domainIssues(values: SsoValues): SsoIssue[] {
  const domains = domainsOf(values.domains);
  const wrong = domains.some((domain) => !DOMAIN.test(domain));
  const missing = values.enabled && domains.length === 0;
  return wrong || missing ? [{ path: ["domains"], problem: "domain" }] : [];
}

export function ssoIssues(values: SsoValues, secretSet: boolean): SsoIssue[] {
  const quiet = !values.enabled && !values.provider_url.trim();
  const connection = quiet ? [] : connectionIssues(values, secretSet);
  return [...connection, ...domainIssues(values), ...mappingIssues(values)];
}

const mappingSchema = z.object({
  group: z.string(),
  role: z.string(),
  workspace_id: z.string(),
});

export const ssoValuesSchema = (secretSet: boolean) =>
  z
    .object({
      enabled: z.boolean(),
      protocol: z.enum(ssoProtocolValues),
      provider_url: z.string(),
      client_id: z.string(),
      client_secret: z.string(),
      domains: z.string(),
      mappings: z.array(mappingSchema),
    })
    .check(
      z.superRefine((values, context) => {
        for (const { path, problem } of ssoIssues(values, secretSet)) {
          context.issues.push({
            code: "custom",
            message: problem,
            path,
            input: values,
          });
        }
      }),
    );
// J5's rules (J5 §8): the address, client ID and secret, the domains and the mappings, each wrong value named by a problem key.
