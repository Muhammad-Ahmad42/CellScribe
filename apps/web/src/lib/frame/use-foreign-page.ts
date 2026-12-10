"use client";

import { useParams } from "next/navigation";

import { scopeFromParams } from "@/lib/navigation";
import { useWorkspace } from "@/lib/session";

export function useForeignPage(): boolean {
  const scope = scopeFromParams(useParams() ?? {});
  const workspaceId =
    scope && "workspaceId" in scope ? scope.workspaceId : null;
  const member = useWorkspace(workspaceId ?? "") !== null;
  return workspaceId !== null && !member;
}
// Whether the address names a workspace that is not a membership (06 §3.3): read from the route, since the frame's scope may differ.
