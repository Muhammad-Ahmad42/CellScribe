import { useEffect } from "react";

import { useLiveRadioStore } from "../store/live-radio-store";

export const useRadioReading = () =>
  useLiveRadioStore((state) => state.reading);
export const useRadioStatus = () => useLiveRadioStore((state) => state.status);
export const useRadioStale = () => useLiveRadioStore((state) => state.stale);
export const useRetryRadio = () => useLiveRadioStore((state) => state.retry);

export function useRadioListener(enabled: boolean): void {
  const start = useLiveRadioStore((state) => state.start);
  useEffect(() => {
    if (enabled) start();
  }, [enabled, start]);
}
// Selector hooks on the live radio store, and the listener that starts when a screen with readings opens and keeps going with the session.
