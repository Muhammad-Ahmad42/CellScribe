import { capabilityValues, type components } from "@cellscribe/contracts";

export type Capability = components["schemas"]["Capability"];

export const CAPABILITIES: readonly Capability[] = capabilityValues;

export const ORGANISATION_CAPABILITIES = [
  "organisations.manage",
  "workspaces.read",
  "workspaces.manage",
  "users.manage",
  "members.manage",
  "roles.read",
  "sso.manage",
  "usage.read",
  "billing.manage",
  "licence.read",
  "licence.manage",
  "deployments.read",
] as const satisfies readonly Capability[];

const organisationCapabilities: ReadonlySet<Capability> = new Set(
  ORGANISATION_CAPABILITIES,
);

export function isOrganisationCapability(capability: Capability): boolean {
  return organisationCapabilities.has(capability);
}
// The capability names from the contract (06 §2.1), and which of them an organisation holds rather than a workspace.
