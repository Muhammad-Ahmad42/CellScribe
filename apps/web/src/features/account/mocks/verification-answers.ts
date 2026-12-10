import { setMockViewer } from "@/lib/session/mocks/mock-viewer";
import { variantFor } from "@/lib/mock/controls";

import type {
  LinkResult,
  VerificationSent,
  VerificationStatus,
} from "../services/verification-service";
import { credentialProblems as problems } from "./credential-problems";
import {
  RATE_LIMITED_SECONDS,
  verificationTokens,
} from "./email-verification.fixtures";
import {
  ACCOUNT_SOURCE,
  dropPending,
  heldPending,
  pendingSignIn,
  resendPending,
} from "./mock-credentials";

export function statusOf(): VerificationStatus | null {
  const held = pendingSignIn();
  return held ? { ...held } : null;
}

export function confirmOf(token: string): LinkResult {
  if (token !== verificationTokens.valid) return { result: "cannot_use" };
  const held = heldPending();
  if (!held) {
    return {
      result: "confirmed",
      email: pendingSignIn()?.email ?? "",
      waiting: false,
      returnTo: null,
    };
  }
  setMockViewer(held.email);
  dropPending();
  return {
    result: "confirmed",
    email: held.email,
    waiting: true,
    returnTo: held.returnTo,
  };
}

export function resendOf(): VerificationSent {
  if (variantFor(ACCOUNT_SOURCE) === "resendRateLimited") {
    throw problems.rateLimited(RATE_LIMITED_SECONDS);
  }
  const sent = resendPending();
  if (!sent) throw problems.invitationInvalid();
  return { email: sent.email, sentAt: sent.sentAt };
}
// Mock only: how A3's fixtures answer (A3 §6): the waiting address, a link checked, and a resend that a 429 can refuse.
