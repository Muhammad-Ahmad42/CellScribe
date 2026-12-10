import { createStore, type StoreApi } from "zustand";

import { now } from "@/lib/clock";
import { type AppError, asAppError } from "@/lib/errors";

import { resendReadyAt, waitUntilAfter } from "../lib/verify-timing";
import { verificationService } from "../services";
import type { VerificationService } from "../services/verification-service";

export const VERIFY_KEY = "account.verify";

export type VerifyView =
  | { kind: "loading" }
  | {
      kind: "waiting";
      email: string;
      readyAt: number;
      since: number;
      resent: boolean;
    }
  | { kind: "nothing" }
  | {
      kind: "confirmed";
      email: string;
      waiting: boolean;
      returnTo: string | null;
    }
  | { kind: "cannot_use" }
  | { kind: "error"; error: AppError };

export type ResendStatus = "idle" | "sending" | "failed";

export interface VerifyState {
  view: VerifyView;
  resend: ResendStatus;
  loadWaiting(): Promise<void>;
  confirm(token: string): Promise<void>;
  resendLink(): Promise<void>;
}

export type VerifyStore = StoreApi<VerifyState>;

type Set = VerifyStore["setState"];
type Get = VerifyStore["getState"];

async function loadWaiting(service: VerificationService, set: Set) {
  set({ view: { kind: "loading" } });
  try {
    const status = await service.status();
    set({
      view: status
        ? {
            kind: "waiting",
            email: status.email,
            readyAt: resendReadyAt(status.sentAt),
            since: now(),
            resent: false,
          }
        : { kind: "nothing" },
    });
  } catch (failure) {
    set({ view: { kind: "error", error: asAppError(failure) } });
  }
}

async function confirm(service: VerificationService, set: Set, token: string) {
  set({ view: { kind: "loading" } });
  try {
    const link = await service.confirm(token);
    set({
      view:
        link.result === "confirmed"
          ? { kind: "confirmed", ...link }
          : { kind: "cannot_use" },
    });
  } catch (failure) {
    set({ view: { kind: "error", error: asAppError(failure) } });
  }
}

function keepWaiting(get: Get, set: Set, error: AppError) {
  const { view } = get();
  const seconds = error.kind === "rate_limited" ? error.retryAfter : null;
  if (view.kind === "waiting" && seconds) {
    const since = now();
    const readyAt = waitUntilAfter(since, seconds);
    set({ view: { ...view, readyAt, since } });
  }
  set({ resend: "failed" });
}

async function resendLink(service: VerificationService, set: Set, get: Get) {
  if (get().resend === "sending") return;
  set({ resend: "sending" });
  try {
    const sent = await service.resend();
    set({
      resend: "idle",
      view: {
        kind: "waiting",
        email: sent.email,
        readyAt: resendReadyAt(sent.sentAt),
        since: now(),
        resent: true,
      },
    });
  } catch (failure) {
    keepWaiting(get, set, asAppError(failure));
  }
}

export function createVerifyStore(
  service: VerificationService = verificationService,
): VerifyStore {
  const confirming = new Map<string, Promise<void>>();
  return createStore<VerifyState>()((set, get) => ({
    view: { kind: "loading" },
    resend: "idle",
    loadWaiting: () => loadWaiting(service, set),
    confirm: (token) => {
      const running = confirming.get(token);
      if (running) return running;
      const run = confirm(service, set, token).finally(() => {
        if (get().view.kind === "error") confirming.delete(token);
      });
      confirming.set(token, run);
      return run;
    },
    resendLink: () => resendLink(service, set, get),
  }));
}
// A3's store (A3 §7, §8): the waiting address and its resend time, a link checked once, and a resend held by a 429.
