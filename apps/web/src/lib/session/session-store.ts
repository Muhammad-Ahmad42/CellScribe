import { createStore } from "zustand";

import { createSessionLoads } from "./session-loads";
import { createSessionMarks } from "./session-marks";
import {
  initialSessionData,
  type SessionData,
  type SessionDeps,
  type SessionState,
  type SessionStore,
} from "./session-types";

export function createSessionStore(
  deps: SessionDeps,
  initial?: Partial<SessionData>,
): SessionStore {
  return createStore<SessionState>()((set, get) => ({
    ...initialSessionData(deps.clock.now(), initial),
    ...createSessionLoads(deps, set, get),
    ...createSessionMarks(deps, set, get),
  }));
}
// The session store factory (06 §5, F2): one store per SessionProvider, never at module level, with its reads and marks.
