import { type components, flagNameValues } from "@cellscribe/contracts";

export type FlagName = components["schemas"]["FlagName"];
export type Flags = components["schemas"]["Flags"];

export const RELEASES = ["mvp", "v1", "v2"] as const;
export type Release = (typeof RELEASES)[number];
export type FlagScope = "organisation" | "workspace";

interface FlagEntry {
  release: Exclude<Release, "mvp">;
  scope: FlagScope;
  installOnly?: true;
}

const v1 = (scope: FlagScope = "workspace"): FlagEntry => ({
  release: "v1",
  scope,
});
const v2: FlagEntry = { release: "v2", scope: "workspace" };

export const FLAG_REGISTRY: Readonly<Record<FlagName, FlagEntry>> = {
  web_workspace: v1(),
  alarms: v1(),
  hourly_data: v1(),
  changes: v1(),
  ask: v1(),
  knowledge_base: v1(),
  manager_pages: v1(),
  compliance_packs: v1(),
  p1_tickets: v1(),
  external_sends: v1(),
  single_sign_on: v1("organisation"),
  sites_and_cells: v1(),
  integrations: v1(),
  field: v1(),
  self_hosted: { ...v1("organisation"), installOnly: true },
  plans_and_licence: v1("organisation"),
  energy_advisor: v2,
  change_proposals: v2,
  field_kit: v2,
  anomaly_detection: v2,
  white_label: v2,
};

export const FLAG_NAMES: readonly FlagName[] = flagNameValues;

export function flagScope(name: FlagName): FlagScope {
  return FLAG_REGISTRY[name].scope;
}

export function isInRelease(itemRelease: Release, release: Release): boolean {
  return RELEASES.indexOf(itemRelease) <= RELEASES.indexOf(release);
}

export function isFlagOnByDefault(name: FlagName, release: Release): boolean {
  const entry = FLAG_REGISTRY[name];
  return !entry.installOnly && isInRelease(entry.release, release);
}

export function releaseDefaults(release: Release, scope: FlagScope): Flags {
  const names = FLAG_NAMES.filter((name) => flagScope(name) === scope);
  return Object.fromEntries(
    names.map((name) => [name, isFlagOnByDefault(name, release)]),
  );
}
// The release flags from the contract with each flag's scope and release (06b), and the defaults a release preset sets.
