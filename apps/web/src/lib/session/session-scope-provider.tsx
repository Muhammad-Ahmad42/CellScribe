"use client";

import type { ReactNode } from "react";

import type { SessionScope } from "./access";
import { SessionScopeContext } from "./session-context";

export interface SessionScopeProviderProps {
  scope: SessionScope;
  children: ReactNode;
}

export function SessionScopeProvider({
  scope,
  children,
}: SessionScopeProviderProps) {
  return <SessionScopeContext value={scope}>{children}</SessionScopeContext>;
}
// Names the scope a layout's pages read capabilities and flags in: its workspace, or its organisation on organisation pages.
