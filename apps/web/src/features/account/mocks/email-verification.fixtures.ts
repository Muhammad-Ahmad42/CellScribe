import { signInAccounts } from "@/lib/session/mocks/sign-in.fixtures";

export const verificationTokens = {
  valid: "verify-valid",
  expired: "verify-expired",
} as const;

export const RATE_LIMITED_SECONDS = 300;

export const verificationPending = {
  email: signInAccounts.unverified.email,
  returnTo: "/invitations/inv-new",
} as const;
// A3's fixtures (A3 §6): the address that waits, where its sign-in returns, the two links, the 60-second timer and the 429 wait.
