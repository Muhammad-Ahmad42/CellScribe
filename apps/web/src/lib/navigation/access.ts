import type { FlagName } from "@/config/flags";
import {
  type AreaId,
  AREAS,
  type EntryCapability,
  type NavEntry,
  navEntry,
  type SettingsGroup,
} from "@/config/navigation";
import { allowsRule, flagIn, type Me, type SessionScope } from "@/lib/session";

import type { RouteParams } from "./href";

export interface NavigationAccess {
  can(rule: EntryCapability): boolean;
  flag(name: FlagName): boolean;
  member?: boolean;
}

export type RouteAccess = "allowed" | "denied" | "missing";

function isMember(me: Me | null, scope: SessionScope | null): boolean {
  if (!me || !scope) return false;
  if ("workspaceId" in scope) {
    return me.workspaces.some(({ id }) => id === scope.workspaceId);
  }
  return me.organisations.some(({ id }) => id === scope.organisationId);
}

export function accessFor(
  me: Me | null,
  scope: SessionScope | null,
): NavigationAccess {
  return {
    can: (rule) => allowsRule(me, rule, scope),
    flag: (name) => flagIn(me, name, scope),
    member: isMember(me, scope),
  };
}

function needsMembership(entry: NavEntry): boolean {
  if (entry.scope === "workspace" || entry.scope === "organisation") {
    return true;
  }
  return entry.path.includes("[organisationId]");
}

export function routeAccess(
  entry: NavEntry | null,
  access: NavigationAccess,
): RouteAccess {
  if (!entry) return "missing";
  if (access.member === false && needsMembership(entry)) return "missing";
  if (entry.flag && !access.flag(entry.flag)) return "missing";
  if (entry.capability && !access.can(entry.capability)) return "denied";
  return "allowed";
}

export function firstAllowed(
  area: AreaId,
  access: NavigationAccess,
  section?: SettingsGroup,
): NavEntry | null {
  const opens = AREAS[area].opens
    .map(navEntry)
    .filter((entry) => !section || entry.settings?.group === section);
  return (
    opens.find((entry) => routeAccess(entry, access) === "allowed") ?? null
  );
}

function single(value: RouteParams[string]): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

export function scopeFor(
  entry: NavEntry,
  params: RouteParams,
): SessionScope | null {
  const workspaceId = single(params.workspaceId);
  const organisationId = single(params.organisationId);
  if (entry.scope === "workspace" && workspaceId) return { workspaceId };
  if (organisationId && needsMembership(entry)) return { organisationId };
  return null;
}
// Who may open an entry (06 §3.3, §8): access over /v1/me, a route's answer (allowed, A8, A9) and an area's or section's first page.
