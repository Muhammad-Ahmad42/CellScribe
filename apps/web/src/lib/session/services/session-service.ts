import type { components } from "@cellscribe/contracts";

export type Me = components["schemas"]["Me"];
export type MeWorkspace = components["schemas"]["MeWorkspace"];
export type MeOrganisation = components["schemas"]["MeOrganisation"];

export interface SessionTimes {
  expiresAt: number | null;
  limitAt: number | null;
}

export interface SessionSnapshot extends SessionTimes {
  me: Me;
}

export interface SessionService {
  getMe(): Promise<SessionSnapshot>;
  markActive(): Promise<SessionTimes>;
  signOut(): Promise<void>;
  subscribe?(listener: () => void): () => void;
}
// The session service (06 §5): /v1/me with the session's two end times, the active mark that moves the idle clock, sign-out.
