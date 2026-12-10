"use client";

import { useMemo } from "react";

import { type SessionScope, useMe, useSessionScope } from "@/lib/session";

import { accessFor, type NavigationAccess } from "./access";

export function useNavigationAccess(
  scope?: SessionScope | null,
): NavigationAccess {
  const me = useMe();
  const current = useSessionScope();
  const chosen = scope === undefined ? current : scope;
  const workspaceId =
    chosen && "workspaceId" in chosen ? chosen.workspaceId : null;
  const organisationId =
    chosen && "organisationId" in chosen ? chosen.organisationId : null;
  return useMemo(() => {
    if (workspaceId) return accessFor(me, { workspaceId });
    if (organisationId) return accessFor(me, { organisationId });
    return accessFor(me, null);
  }, [me, workspaceId, organisationId]);
}
// The one access object the frame and the route guards share, over the session's /v1/me in the layout's scope or the one given.
