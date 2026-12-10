import { createStore, type StoreApi } from "zustand";

import { passwordResetService } from "../services";
import type { PasswordResetService } from "../services/password-reset-service";

export const FORGOT_KEY = "account.forgot";

export type ForgotStatus = "idle" | "sending" | "sent" | "unavailable";

export interface ForgotState {
  status: ForgotStatus;
  sentTo: string | null;
  request(email: string): Promise<void>;
}

export type ForgotStore = StoreApi<ForgotState>;

export function createForgotStore(
  service: PasswordResetService = passwordResetService,
): ForgotStore {
  return createStore<ForgotState>()((set, get) => ({
    status: "idle",
    sentTo: null,
    async request(email) {
      if (get().status === "sending") return;
      set({ status: "sending" });
      try {
        await service.request(email);
        set({ status: "sent", sentTo: email });
      } catch {
        set({ status: "unavailable" });
      }
    },
  }));
}
// A4's store (A4 §7, §8): one request at a time, then the sent state for the address typed, or the unavailable banner.
