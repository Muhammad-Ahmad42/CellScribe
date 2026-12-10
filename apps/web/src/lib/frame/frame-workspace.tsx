"use client";

import { type ReactNode, useMemo } from "react";

import { pickWorkspace, useLastWorkspace } from "@/lib/navigation";
import {
  type Me,
  type MeWorkspace,
  type SessionScope,
  SessionScopeProvider,
  useMe,
  useSessionScope,
} from "@/lib/session";

export function frameWorkspaceOf(
  me: Me | null,
  scope: SessionScope | null,
  lastId: string | null,
): MeWorkspace | null {
  const pageId = scope && "workspaceId" in scope ? scope.workspaceId : null;
  return pickWorkspace(me, pageId, lastId);
}

export function useFrameWorkspace(): MeWorkspace | null {
  const me = useMe();
  const scope = useSessionScope();
  const lastId = useLastWorkspace();
  return useMemo(
    () => frameWorkspaceOf(me, scope, lastId),
    [me, scope, lastId],
  );
}

export function useFrameScope(): SessionScope | null {
  const workspace = useFrameWorkspace();
  const page = useSessionScope();
  return useMemo(
    () => (workspace ? { workspaceId: workspace.id } : page),
    [workspace, page],
  );
}

export function FrameScope({ children }: { children: ReactNode }) {
  const scope = useFrameScope();
  if (!scope) return children;
  return <SessionScopeProvider scope={scope}>{children}</SessionScopeProvider>;
}
// The workspace the frame shows (C1 §4.5, P53): the page's if a membership, else the last one (the cookie), else the first.
