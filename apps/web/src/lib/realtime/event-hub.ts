import type { StoreApi } from "zustand";

import {
  createEventFolding,
  type LiveEventHandler,
  type Registration,
} from "./event-folding";
import { createLiveStatus, type LiveStatus } from "./live-status";
import type { LiveEventType } from "./schemas/live-event-schema";
import type { LiveEventSource } from "./services/event-source";
import { openConnection } from "./stream-connection";
import { systemTimers, type Timers } from "./timers";

export interface ConnectOptions {
  onClosed?: () => Promise<boolean>;
}

export interface EventHub {
  status: StoreApi<LiveStatus>;
  register(
    types: readonly LiveEventType[],
    handler: LiveEventHandler,
    resourceId?: string,
  ): () => void;
  connect(
    source: LiveEventSource,
    workspaceId: string,
    options?: ConnectOptions,
  ): () => void;
}

export function createEventHub(timers: Timers = systemTimers): EventHub {
  const registrations = new Set<Registration>();
  const folding = createEventFolding(registrations, timers);
  const status = createLiveStatus(timers);
  return {
    status: status.store,
    register(types, handler, resourceId) {
      const registration = { types: new Set(types), resourceId, handler };
      registrations.add(registration);
      return () => {
        registrations.delete(registration);
      };
    },
    connect(source, workspaceId, { onClosed } = {}) {
      const close = openConnection({
        source,
        workspaceId,
        timers,
        status,
        push: folding.push,
        onClosed,
      });
      return () => {
        close();
        folding.stop();
        status.stop();
      };
    },
  };
}
// The events hub of one workspace frame (06 §6.5): one stream that reopens, the handlers registered on it, its bursts, its status.
