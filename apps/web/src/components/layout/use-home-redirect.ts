"use client";

import { useParams } from "next/navigation";

import { navEntry } from "@/config/navigation";
import {
  hrefFor,
  routeAccess,
  scopeFor,
  startHrefOf,
  useNavigationAccess,
} from "@/lib/navigation";
import { useSessionStatus, useWorkspace } from "@/lib/session";

const HOME = navEntry("home.overview");

const pathOf = (href: string) =>
  (href.split(/[?#]/)[0] ?? "").replace(/\/+$/, "");

export function useHomeRedirect(): string | null {
  const scope = scopeFor(HOME, useParams() ?? {});
  const access = useNavigationAccess(scope);
  const { status } = useSessionStatus();
  const workspace = useWorkspace(
    scope && "workspaceId" in scope ? scope.workspaceId : "",
  );
  if (status !== "ready" || !workspace) return null;
  if (routeAccess(HOME, access) !== "denied") return null;
  const start = startHrefOf(workspace);
  const home = hrefFor(HOME.id, { workspaceId: workspace.id });
  return pathOf(start) === pathOf(home) ? null : start;
}
// Where a workspace's Home leads when it is denied (06 §3.3): the workspace's start route, unless that is Home itself, which shows A8.
