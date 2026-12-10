"use client";

import { useEffect } from "react";

import { lastWorkspaceCookie } from "@/lib/navigation";
import { useSessionScope, useWorkspace } from "@/lib/session";

export function RememberWorkspace() {
  const scope = useSessionScope();
  const workspaceId =
    scope && "workspaceId" in scope ? scope.workspaceId : null;
  const member = useWorkspace(workspaceId ?? "") !== null;
  useEffect(() => {
    if (member && workspaceId) {
      document.cookie = lastWorkspaceCookie(workspaceId);
    }
  }, [member, workspaceId]);
  return null;
}
// Writes the last-workspace cookie (06 §3.3) once the layout's workspace is a membership: path /, a year, SameSite=Lax, Secure on https.
