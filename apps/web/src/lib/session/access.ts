import {
  type Capability,
  isOrganisationCapability,
} from "@/config/capabilities";
import { type FlagName, flagScope } from "@/config/flags";

import type {
  Me,
  MeOrganisation,
  MeWorkspace,
} from "./services/session-service";

export type SessionScope = { workspaceId: string } | { organisationId: string };
export type CapabilityRule = Capability | { anyOf: readonly Capability[] };

function workspaceIn(me: Me, scope: SessionScope): MeWorkspace | null {
  if (!("workspaceId" in scope)) return null;
  return me.workspaces.find(({ id }) => id === scope.workspaceId) ?? null;
}

function organisationIn(me: Me, scope: SessionScope): MeOrganisation | null {
  const id =
    "organisationId" in scope
      ? scope.organisationId
      : workspaceIn(me, scope)?.organisation_id;
  return (
    me.organisations.find((organisation) => organisation.id === id) ?? null
  );
}

export function canIn(
  me: Me | null,
  capability: Capability,
  scope: SessionScope | null,
): boolean {
  if (!me || !scope) return false;
  const holder = isOrganisationCapability(capability)
    ? organisationIn(me, scope)
    : workspaceIn(me, scope);
  return holder?.capabilities.includes(capability) ?? false;
}

export function allowsRule(
  me: Me | null,
  rule: CapabilityRule,
  scope: SessionScope | null,
): boolean {
  if (typeof rule === "string") return canIn(me, rule, scope);
  return rule.anyOf.some((capability) => canIn(me, capability, scope));
}

export function flagIn(
  me: Me | null,
  name: FlagName,
  scope: SessionScope | null,
): boolean {
  if (!me || !scope) return false;
  const holder =
    flagScope(name) === "organisation"
      ? organisationIn(me, scope)
      : workspaceIn(me, scope);
  return holder?.flags[name] === true;
}
// Reads /v1/me for a scope (06 §8, 0009 C12): a capability or flag from its workspace or organisation; anything missing is off.
