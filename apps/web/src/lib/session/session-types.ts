import type { StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";

import type {
  Me,
  SessionService,
  SessionTimes,
} from "./services/session-service";
import type { SessionClock, SessionEndReason } from "./session-clock";

export type SessionStatus = "loading" | "ready" | "error" | "expired";

export interface SessionRenewal {
  status: "idle" | "renewing" | "failed";
  error: AppError | null;
}

export interface SessionData extends SessionTimes {
  status: SessionStatus;
  me: Me | null;
  reason: SessionEndReason | null;
  error: AppError | null;
  renewal: SessionRenewal;
  now: number;
}

export interface SessionActions {
  load(): Promise<void>;
  retry(): Promise<void>;
  refresh(): Promise<void>;
  check(): Promise<boolean>;
  markActive(): Promise<void>;
  renew(): Promise<void>;
  signOut(): Promise<void>;
  expire(reason: SessionEndReason): void;
  tick(): void;
}

export type SessionState = SessionData & SessionActions;
export type SessionStore = StoreApi<SessionState>;
export type SessionSet = SessionStore["setState"];
export type SessionGet = SessionStore["getState"];

export interface SessionDeps {
  service: SessionService;
  clock: SessionClock;
}

export const IDLE_RENEWAL: SessionRenewal = { status: "idle", error: null };

export function initialSessionData(
  now: number,
  initial: Partial<SessionData> = {},
): SessionData {
  return {
    status: "loading",
    me: null,
    expiresAt: null,
    limitAt: null,
    reason: null,
    error: null,
    renewal: IDLE_RENEWAL,
    now,
    ...initial,
  };
}
// The session store's shape (06 §5): its status, /v1/me, the two end times, the end reason, the renewal and its actions.
