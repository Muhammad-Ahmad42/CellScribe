import { createStore, type StoreApi } from "zustand";

import { PAUSE_AFTER_MS, type Timers } from "./timers";

export interface LiveStatus {
  connected: boolean;
  paused: boolean;
}

export const OFFLINE_STATUS: LiveStatus = { connected: false, paused: false };

export interface LiveStatusTracker {
  store: StoreApi<LiveStatus>;
  connected(): void;
  disconnected(): void;
  stop(): void;
}

export function createLiveStatus(timers: Timers): LiveStatusTracker {
  const store = createStore<LiveStatus>()(() => OFFLINE_STATUS);
  let handle: unknown = null;
  const clear = () => {
    if (handle !== null) timers.clearTimeout(handle);
    handle = null;
  };
  return {
    store,
    connected() {
      clear();
      store.setState({ connected: true, paused: false });
    },
    disconnected() {
      store.setState({ connected: false });
      handle ??= timers.setTimeout(() => {
        handle = null;
        store.setState({ paused: true });
      }, PAUSE_AFTER_MS);
    },
    stop() {
      clear();
      store.setState(OFFLINE_STATUS);
    },
  };
}
// The stream's status (C1 §8, P54): connected or not, and paused once 30 s pass without a connection, until it returns.
