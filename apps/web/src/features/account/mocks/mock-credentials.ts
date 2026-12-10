import { now } from "@/lib/clock";
import { variantFor } from "@/lib/mock/controls";
import { readMockViewer, setMockViewer } from "@/lib/session/mocks/mock-viewer";
import { signInAccounts } from "@/lib/session/mocks/sign-in.fixtures";

import { verificationPending } from "./email-verification.fixtures";

export const ACCOUNT_SOURCE = "account";

export interface MockViewer {
  email: string;
  verified: boolean;
}

export interface MockPending {
  email: string;
  returnTo: string | null;
  sentAt: number;
}

const created = new Set<string>();
const usedInvitations = new Set<string>();
const usedResets = new Set<string>();
let pending: MockPending | null = null;

export function mockViewer(): MockViewer | null {
  const variant = variantFor(ACCOUNT_SOURCE);
  if (variant === "viewerActive") {
    return { email: signInAccounts.active.email, verified: true };
  }
  if (variant === "viewerUnverified") {
    return { email: signInAccounts.unverified.email, verified: false };
  }
  const email = readMockViewer();
  return email ? { email, verified: true } : null;
}

export const accountExists = (email: string) => created.has(email);
export const createMockAccount = (email: string) => void created.add(email);
export const invitationUsed = (token: string) => usedInvitations.has(token);
export const consumeInvitation = (token: string) =>
  void usedInvitations.add(token);
export const resetUsed = (token: string) => usedResets.has(token);
export const consumeReset = (token: string) => void usedResets.add(token);

export function holdPending(email: string, returnTo: string | null) {
  pending = { email, returnTo, sentAt: now() };
}

export function pendingSignIn(): MockPending | null {
  if (variantFor(ACCOUNT_SOURCE) === "verifyNothingWaiting") return null;
  pending ??= {
    email: verificationPending.email,
    returnTo: null,
    sentAt: now(),
  };
  return pending;
}

export const heldPending = (): MockPending | null => pending;

export function resendPending(): MockPending | null {
  const held = pendingSignIn();
  if (held) held.sentAt = now();
  return held;
}

export function dropPending() {
  pending = null;
}

export function resetMockCredentials() {
  created.clear();
  usedInvitations.clear();
  usedResets.clear();
  pending = null;
  setMockViewer(null);
}
// Mock only: who is signed in, the account A2 made, the link waiting on A3, and the links used.
