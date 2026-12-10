import type {
  AreaId,
  EntryCapability,
  PageSpec,
  RoutePattern,
} from "./nav-types";

type Extra = Omit<PageSpec, "path" | "scope" | "area" | "capability">;

export const WORKSPACE_ROOT = "/w/[workspaceId]";
export const ORGANISATION_ROOT = "/org/[organisationId]";

export function inWorkspace(
  path: "" | RoutePattern,
  area: AreaId,
  capability: EntryCapability,
  extra: Extra = {},
): PageSpec {
  const full: RoutePattern = `${WORKSPACE_ROOT}${path}`;
  return { path: full, scope: "workspace", area, capability, ...extra };
}

export function inOrganisation(
  path: RoutePattern,
  capability: EntryCapability,
  extra: Extra = {},
): PageSpec {
  const full: RoutePattern = `${ORGANISATION_ROOT}${path}`;
  return {
    path: full,
    scope: "organisation",
    area: "settings",
    capability,
    ...extra,
  };
}

export function inAccount(path: RoutePattern, extra: Extra = {}): PageSpec {
  return {
    path: `/account${path}`,
    scope: "account",
    area: "settings",
    ...extra,
  };
}

export function publicPage(path: RoutePattern, extra: Extra = {}): PageSpec {
  return { path, scope: "public", area: null, ...extra };
}

export function setupPage(
  path: RoutePattern,
  capability?: EntryCapability,
  extra: Extra & Partial<Pick<PageSpec, "area">> = {},
): PageSpec {
  const spec: PageSpec = { path, scope: "setup", area: null, ...extra };
  return capability ? { ...spec, capability } : spec;
}
// Builders for page specs, so each 06b row reads as one call: workspace, organisation, account, public and setup pages.
