import { createStore, type StoreApi } from "zustand";

import { asAppError } from "@/lib/errors";

import { viewerService } from "../services";
import type { ViewerService } from "../services/viewer-service";

export const EXPIRED_KEY = "account.expired";

export type StartStatus = "idle" | "starting" | "failed";

export interface ExpiredState {
  status: StartStatus;
  traceId: string | null;
  start(): Promise<boolean>;
}

export type ExpiredStore = StoreApi<ExpiredState>;

export function createExpiredStore(
  service: ViewerService = viewerService,
): ExpiredStore {
  return createStore<ExpiredState>()((set, get) => ({
    status: "idle",
    traceId: null,
    async start() {
      if (get().status === "starting") return false;
      set({ status: "starting", traceId: null });
      try {
        await service.startSignIn();
        return true;
      } catch (failure) {
        set({ status: "failed", traceId: asAppError(failure).traceId });
        return false;
      }
    },
  }));
}
// A6's store (A6 §7, §8): starting sign-in one click at a time, busy while it runs, and a failure with its trace ID for the banner.
