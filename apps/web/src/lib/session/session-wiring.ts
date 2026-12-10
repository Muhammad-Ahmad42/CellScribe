import {
  onPermissionDenied,
  onSessionLost,
  type SignalContext,
} from "@/lib/errors";

import { trackActivity } from "./activity-tracker";
import { startSessionTicker } from "./session-ticker";
import type { SessionDeps, SessionStore } from "./session-types";

const ME_PATH = /\/v1\/me(?:[?#]|$)/;

export function isMeRequest({ url, source }: SignalContext): boolean {
  return source === "session" || (url !== null && ME_PATH.test(url));
}

export function connectSession(
  store: SessionStore,
  deps: SessionDeps,
): () => void {
  const actions = () => store.getState();
  const stops = [
    startSessionTicker(store, deps.clock),
    onSessionLost(() => actions().expire("lost")),
    onPermissionDenied((_error, context) => {
      if (!isMeRequest(context)) void actions().refresh();
    }),
    deps.service.subscribe?.(() => void actions().refresh()),
    trackActivity(
      () => void actions().markActive(),
      () => actions().tick(),
    ),
  ];
  return () => {
    for (const stop of stops) stop?.();
  };
}
// Connects a session store: its clock, a 401 ending it, a 403 refreshing /v1/me (never for /v1/me itself), the service's changes, activity.
