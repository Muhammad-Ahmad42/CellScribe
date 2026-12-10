"use client";

import { type ReactNode, useEffect, useState } from "react";

import { type SessionService, sessionService } from "./services";
import { type SessionClock, systemClock } from "./session-clock";
import { SessionContext } from "./session-context";
import { createSessionStore } from "./session-store";
import type { SessionData, SessionDeps } from "./session-types";
import { connectSession } from "./session-wiring";

export interface SessionProviderProps {
  children: ReactNode;
  service?: SessionService;
  clock?: SessionClock;
  initial?: Partial<SessionData>;
}

export function SessionProvider({
  children,
  service = sessionService,
  clock = systemClock,
  initial,
}: SessionProviderProps) {
  const [deps] = useState<SessionDeps>(() => ({ service, clock }));
  const [store] = useState(() => createSessionStore(deps, initial));
  useEffect(() => connectSession(store, deps), [store, deps]);
  useEffect(() => {
    void store.getState().load();
  }, [store]);
  return <SessionContext value={store}>{children}</SessionContext>;
}
// The root session provider (06 §5, F2): makes one session store, connects its clock, signals and activity, and loads /v1/me.
