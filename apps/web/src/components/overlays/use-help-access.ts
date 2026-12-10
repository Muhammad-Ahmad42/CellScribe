"use client";

import { usePathname } from "next/navigation";

import type { NavEntry } from "@/config/navigation";
import { useFrameWorkspace } from "@/lib/frame";
import {
  hrefFor,
  matchPath,
  routeAccess,
  scopeFor,
  useNavigationAccess,
} from "@/lib/navigation";
import { canIn, useMe } from "@/lib/session";

export interface HelpAccess {
  entry: NavEntry | null;
  member: boolean;
  serviceHealthHref: string | null;
}

export function useHelpAccess(): HelpAccess {
  const match = matchPath(usePathname() ?? "");
  const me = useMe();
  const scope = match ? scopeFor(match.entry, match.params) : null;
  const access = useNavigationAccess(scope);
  const workspace = useFrameWorkspace();
  const entry =
    match && routeAccess(match.entry, access) === "allowed"
      ? match.entry
      : null;
  const workspaceId = workspace?.id;
  const allowed =
    workspaceId !== undefined &&
    canIn(me, "service_health.read", { workspaceId });
  return {
    entry,
    member: (me?.workspaces.length ?? 0) > 0,
    serviceHealthHref: allowed
      ? hrefFor("settings.serviceHealth", { workspaceId })
      : null,
  };
}
// What O4 shows: the page's entry when the person may open it in the page's own scope, membership, and J21's link with service_health.read.
