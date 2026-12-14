import { create } from "zustand";

import { toAppError, type AppError } from "@/lib/http/problem";

import type { RadioReading } from "../schemas/radio";
import { telephony } from "../services";

export type RadioStatus = "idle" | "waiting" | "live" | "error" | "unavailable";

export const STALE_AFTER_MS = 10000;

type LiveRadioState = {
  status: RadioStatus;
  reading: RadioReading | null;
  stale: boolean;
  error: AppError | null;
  start: () => void;
  stop: () => void;
  retry: () => void;
};

let unsubscribe: (() => void) | null = null;
let staleTimer: ReturnType<typeof setInterval> | null = null;

function ageOf(reading: RadioReading | null): number {
  return reading ? Date.now() - Date.parse(reading.taken_at) : 0;
}

const INITIAL = {
  status: "idle" as RadioStatus,
  reading: null,
  stale: false,
  error: null,
};

export const useLiveRadioStore = create<LiveRadioState>((set, get) => ({
  ...INITIAL,
  start: () => {
    if (unsubscribe) return;
    if (!telephony.radioAvailable())
      return set({ ...INITIAL, status: "unavailable" });
    set({ ...INITIAL, status: "waiting" });
    unsubscribe = telephony.subscribeRadio({
      onReading: (reading) =>
        set({
          reading,
          status: "live",
          stale: ageOf(reading) > STALE_AFTER_MS,
        }),
      onError: (problem) =>
        set({ status: "error", error: toAppError(problem) }),
    });
    staleTimer = setInterval(() => {
      const stale = ageOf(get().reading) > STALE_AFTER_MS;
      if (stale !== get().stale) set({ stale });
    }, 1000);
  },
  stop: () => {
    unsubscribe?.();
    unsubscribe = null;
    if (staleTimer) clearInterval(staleTimer);
    staleTimer = null;
    set(INITIAL);
  },
  retry: () => {
    get().stop();
    get().start();
  },
}));
// K4's live radio store: the latest reading at most once a second, waiting, stale after 10 s, unavailable on iOS, or failed.
