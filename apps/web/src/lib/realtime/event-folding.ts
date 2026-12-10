import { reportError } from "@/lib/errors";

import type { LiveEvent, LiveEventType } from "./schemas/live-event-schema";
import { FOLD_WINDOW_MS, type Timers } from "./timers";

export type LiveEventHandler = (
  event: LiveEvent,
  burst: readonly LiveEvent[],
) => void;

export interface Registration {
  types: ReadonlySet<LiveEventType>;
  resourceId?: string;
  handler: LiveEventHandler;
}

export function matches(registration: Registration, event: LiveEvent) {
  if (event.type === "reset") return true;
  if (!registration.types.has(event.type)) return false;
  const { resourceId } = registration;
  return resourceId === undefined || event.resource_id === resourceId;
}

function deliver(registration: Registration, burst: readonly LiveEvent[]) {
  const matching = burst.filter((event) => matches(registration, event));
  const latest = matching.at(-1);
  if (!latest) return;
  try {
    registration.handler(latest, matching);
  } catch (failure) {
    reportError(failure);
  }
}

export function createEventFolding(
  registrations: ReadonlySet<Registration>,
  timers: Timers,
) {
  let queue: LiveEvent[] = [];
  let handle: unknown = null;
  const flush = () => {
    handle = null;
    const burst = queue;
    queue = [];
    for (const registration of [...registrations]) deliver(registration, burst);
  };
  return {
    push(event: LiveEvent) {
      queue.push(event);
      handle ??= timers.setTimeout(flush, FOLD_WINDOW_MS);
    },
    stop() {
      if (handle !== null) timers.clearTimeout(handle);
      handle = null;
      queue = [];
    },
  };
}
// Folds a burst of live events into one call per registered handler with its latest match; reset reaches every handler.
