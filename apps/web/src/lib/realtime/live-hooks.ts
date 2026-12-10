import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useSyncExternalStore,
} from "react";

import type { LiveEventHandler } from "./event-folding";
import type { EventHub } from "./event-hub";
import { type LiveStatus, OFFLINE_STATUS } from "./live-status";
import {
  isLiveEventType,
  type LiveEventType,
} from "./schemas/live-event-schema";

export const EventsContext = createContext<EventHub | null>(null);

const noSubscription = () => () => undefined;
const offline = () => OFFLINE_STATUS;

export function useLiveEvent(
  types: readonly LiveEventType[],
  onEvent: LiveEventHandler,
  resourceId?: string,
) {
  const hub = useContext(EventsContext);
  const handle = useEffectEvent(onEvent);
  const key = types.join(" ");
  useEffect(() => {
    if (!hub) return;
    const followed = key.split(" ").filter(isLiveEventType);
    return hub.register(
      followed,
      (event, burst) => handle(event, burst),
      resourceId,
    );
  }, [hub, key, resourceId]);
}

export function useLiveStatus(): LiveStatus {
  const hub = useContext(EventsContext);
  return useSyncExternalStore(
    hub?.status.subscribe ?? noSubscription,
    hub ? hub.status.getState : offline,
    offline,
  );
}
// Hooks over the workspace's events hub: follow event types, optionally for one resource, and read the stream's status.
