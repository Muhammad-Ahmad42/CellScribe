import type { SessionData } from "../session-types";
import {
  IDLE_MS,
  LIMIT_MS,
  SECOND_MS,
  WARNING_SECONDS,
} from "@/config/session";
import { meFixtures } from "./me.fixtures";
import { clockFixtures } from "@/lib/clock/mocks";

export const SESSION_REFERENCE_NOW = Date.parse(clockFixtures.referenceMorning);

const SIGNED_IN_AT = Date.parse("2026-11-18T04:55:00Z");
const WARNING_ENDS = SESSION_REFERENCE_NOW + WARNING_SECONDS * SECOND_MS;

const ready: Partial<SessionData> = {
  status: "ready",
  me: meFixtures.twoWorkspaces,
  expiresAt: SESSION_REFERENCE_NOW + IDLE_MS,
  limitAt: SIGNED_IN_AT + LIMIT_MS,
  now: SESSION_REFERENCE_NOW,
};

export const sessionFixtures = {
  loading: { status: "loading", now: SESSION_REFERENCE_NOW },
  ready,
  endingSoon: { ...ready, expiresAt: WARNING_ENDS },
  endingAtLimit: { ...ready, expiresAt: WARNING_ENDS, limitAt: WARNING_ENDS },
  expiredIdle: { ...ready, status: "expired", reason: "idle" },
  expiredLimit: { ...ready, status: "expired", reason: "limit" },
  expiredLost: { ...ready, status: "expired", reason: "lost" },
} satisfies Record<string, Partial<SessionData>>;

export type SessionFixture = keyof typeof sessionFixtures;
// Session store states for tests and the gallery (C1 §6, O14 §6): loading, ready, ending soon, at the limit, and each end reason.
