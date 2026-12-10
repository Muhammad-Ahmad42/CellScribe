import type { Me, SessionScope } from "@/lib/session";

import type { RouteParams } from "./href";

function single(value: RouteParams[string]): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

export function scopeFromParams(params: RouteParams): SessionScope | null {
  const workspaceId = single(params.workspaceId);
  if (workspaceId) return { workspaceId };
  const organisationId = single(params.organisationId);
  return organisationId ? { organisationId } : null;
}

export function paramsFor(
  me: Me | null,
  scope: SessionScope | null,
): Readonly<Record<string, string>> {
  if (!scope) return {};
  if ("organisationId" in scope) {
    return { organisationId: scope.organisationId };
  }
  const workspace = me?.workspaces.find(({ id }) => id === scope.workspaceId);
  return workspace
    ? { workspaceId: workspace.id, organisationId: workspace.organisation_id }
    : { workspaceId: scope.workspaceId };
}
// The scope an address names, and the params a scope gives links: a workspace's own ID and its organisation's.
