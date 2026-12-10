"use client";

import { createContext, useContext } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/shallow";

import type { SessionScope } from "./access";
import type { SessionState, SessionStore } from "./session-types";

export const SessionContext = createContext<SessionStore | null>(null);
export const SessionScopeContext = createContext<SessionScope | null>(null);

export function useSessionStore(): SessionStore {
  const store = useContext(SessionContext);
  if (!store) throw new Error("Session hooks need a SessionProvider above.");
  return store;
}

export function useSessionSelector<U>(select: (state: SessionState) => U): U {
  return useStore(useSessionStore(), select);
}

export function useShallowSession<U>(select: (state: SessionState) => U): U {
  return useStore(useSessionStore(), useShallow(select));
}

export function useSessionScope(): SessionScope | null {
  return useContext(SessionScopeContext);
}
// The session's React contexts: the store a SessionProvider makes, the scope a layout names, and selectors over the store.
